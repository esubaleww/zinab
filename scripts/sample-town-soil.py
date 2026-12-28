"""Sample iSDAsoil at Zinab's public presets only.

After npm ci, install rasterio (tested with 1.5.2) in a Python environment
and run python scripts/sample-town-soil.py. GDAL reads HTTP byte ranges.
Source and attribution: https://www.isda-africa.com/isdasoil/isdasoil-on-aws/
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
"""

import json
import subprocess
from pathlib import Path
from urllib.request import urlopen

import certifi
import rasterio
from rasterio.warp import transform

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://isdasoil.s3.amazonaws.com/soil_data"
LAYERS = {
    "ph": ("ph", "x/10", ""),
    "clayPct": ("clay_content", None, "%"),
    "sandPct": ("sand_content", None, "%"),
}


def sample(towns, key, layer, conversion, unit):
    base = f"{BASE}/{layer}/{layer}"
    with urlopen(base + ".json", timeout=30) as response:
        metadata = json.load(response)
    image = metadata["assets"]["image"]
    if (image["eo:bands"][0]["name"] != "mean_0_20"
            or metadata["back-transformation"] != conversion or metadata["unit"] != unit):
        raise ValueError(f"Check changed iSDAsoil metadata for {layer}")

    with rasterio.open(base + ".tif") as raster:
        if raster.crs.to_epsg() != 3857 or raster.res != (30, 30) or raster.nodata is None:
            raise ValueError(f"Unexpected grid for {layer}")
        x, y = transform("EPSG:4326", raster.crs,
                         [t["lon"] for t in towns], [t["lat"] for t in towns])
        pixels = raster.sample(zip(x, y), indexes=1)
        for town, pixel in zip(towns, pixels, strict=True):
            if pixel[0] == raster.nodata:
                raise ValueError(f"No {layer} value at {town['id']}")
            raw = int(pixel[0])
            town[key] = raw / 10 if conversion == "x/10" else raw


def main():
    presets = subprocess.check_output([
        "node", "--require", "tsx/cjs", "-e",
        "console.log(JSON.stringify(require('./src/lib/presets.ts').PRESETS))",
    ], cwd=ROOT)
    towns = [{k: p[k] for k in ("id", "lat", "lon")} for p in json.loads(presets)]
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_TIMEOUT=30,
                      GDAL_HTTP_MAX_RETRY=2, CURL_CA_BUNDLE=certifi.where()):
        for key, args in LAYERS.items():
            print(f"Sampling {key}...", flush=True)
            sample(towns, key, *args)

    result = {
        "source": "iSDAsoil by iSDA", "catalog": f"{BASE}/collection.json",
        "license": "CC BY 4.0", "depthCm": [0, 20], "resolutionM": 30,
        "band": "mean_0_20", "towns": towns,
    }
    (ROOT / "data/town-soil.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
