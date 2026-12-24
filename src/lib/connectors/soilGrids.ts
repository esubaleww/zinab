import { z } from "zod";
import type { SoilProfile } from "../types";

const BASE = "https://rest.isric.org/soilgrids/v2.0/properties/query";
const DEPTH = "0-5cm";
const profile = z.object({
  properties: z.object({ layers: z.array(z.unknown()) }),
});
const layerSchema = z.object({
  name: z.string(),
  unit_measure: z.object({ d_factor: z.literal(10) }).optional(),
  depths: z.array(z.object({
    label: z.string(),
    values: z.object({ mean: z.number().nullish() }),
  })),
});

export async function fetchSoil(lat: number, lon: number): Promise<SoilProfile> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    depth: DEPTH,
    value: "mean",
  });
  for (const name of ["phh2o", "clay", "sand", "soc"]) params.append("property", name);

  const res = await fetch(`${BASE}?${params}`, {
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`SoilGrids failed (${res.status})`);
  const { properties } = profile.parse(await res.json());

  // A malformed or differently scaled layer must not erase the other properties.
  const layers = properties.layers.map(item => layerSchema.safeParse(item).data);
  // ISRIC maps pH × 10, clay/sand in g/kg and organic carbon in dg/kg.
  const value = (name: string, maximum: number) => {
    const layer = layers.find(item => item?.name === name);
    const raw = layer?.depths.find(depth => depth.label === DEPTH)?.values.mean;
    return raw != null && raw >= 0 && raw <= maximum * 10 ? raw / 10 : null;
  };

  const clayPct = value("clay", 100);
  const sandPct = value("sand", 100);
  const invalidTexture = clayPct != null && sandPct != null && clayPct + sandPct > 100;
  return {
    source: "soilgrids",
    ph: value("phh2o", 14),
    clayPct: invalidTexture ? null : clayPct,
    sandPct: invalidTexture ? null : sandPct,
    organicCarbon: value("soc", 1000),
  };
}
