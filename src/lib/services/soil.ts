import samples from "../../../data/town-soil.json";
import { getCachedSoil } from "../connectors/soilCache";
import type { SoilProfile } from "../types";

export async function getSoil(lat: number, lon: number): Promise<SoilProfile> {
  // These are individual pixels at exact preset coordinates. Never use a
  // nearest-town lookup or combine different depths into one soil profile.
  const sample = samples.towns.find(town => town.lat === lat && town.lon === lon);
  try {
    const soil = await getCachedSoil(lat, lon);
    if (!sample || soil.ph != null || soil.clayPct != null || soil.sandPct != null) return soil;
  } catch (error) {
    if (!sample) throw error;
  }
  const { ph, clayPct, sandPct } = sample;
  return { source: "isdasoil", ph, clayPct, sandPct, organicCarbon: null };
}
