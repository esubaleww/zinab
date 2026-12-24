"""Generate server-only woreda data from the December 2026 HDX GeoJSON ZIP.

Source: Ethiopia - Subnational Administrative Boundaries, CSA and BoFED via OCHA
https://data.humdata.org/dataset/cod-ab-eth (CC BY 3.0 IGO).
Usage: python scripts/build-woredas.py path/to/eth_admin_boundaries.geojson.zip
"""

import argparse
import gzip
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile


SHA256 = "cfa5e6ddb7b712f80172d68b8469f833dfb8d76abda5d13c56a121fa60564209"
OUTPUT = Path(__file__).resolve().parents[1] / "data" / "woredas.json.gz"


def encode_polygon(properties, polygon):
    # Keep every vertex and hole. Store integer microdegrees relative to the
    # preceding vertex so small deltas compress well in long boundary lines.
    rings = []
    west, south, east, north = 180_000_000, 90_000_000, -180_000_000, -90_000_000
    for ring in polygon:
        if len(ring) < 4 or ring[0] != ring[-1]:
            raise ValueError("Expected a closed ring")
        coords = []
        prev_x = prev_y = 0
        for lon, lat in ring:
            x, y = round(lon * 1_000_000), round(lat * 1_000_000)
            west, east = min(west, x), max(east, x)
            south, north = min(south, y), max(north, y)
            coords.extend((x - prev_x, y - prev_y))
            prev_x, prev_y = x, y
        rings.append(coords)
    return {
        "woreda": properties["adm3_name"],
        "zone": properties["adm2_name"],
        "region": properties["adm1_name"],
        "bounds": [west, south, east, north],
        "rings": rings,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    archive = parser.parse_args().archive
    if hashlib.sha256(archive.read_bytes()).hexdigest() != SHA256:
        parser.error("Unexpected archive. Check the HDX edition before updating the checksum.")
    with ZipFile(archive) as source, source.open("eth_admin3.geojson") as data:
        features = json.load(data)["features"]

    polygons = []
    for feature in features:
        geometry = feature["geometry"]
        if geometry["type"] != "MultiPolygon":
            raise ValueError("Unexpected boundary geometry")
        for polygon in geometry["coordinates"]:
            polygons.append(encode_polygon(feature["properties"], polygon))

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(polygons, separators=(",", ":")).encode("utf-8")
    with gzip.GzipFile(OUTPUT, "wb", compresslevel=9, mtime=0) as target:
        target.write(payload)
    print(f"{len(features)} districts, {len(polygons)} polygons, {OUTPUT.stat().st_size} bytes")


if __name__ == "__main__":
    main()
