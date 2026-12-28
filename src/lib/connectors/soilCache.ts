import { fetchSoil } from "./soilGrids";
import type { SoilProfile } from "../types";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 256;
const cache = new Map<string, { soil: SoilProfile; expiresAt: number }>();
const pending = new Map<string, Promise<SoilProfile>>();
const requestTimes: number[] = [];

export class SoilRateLimit extends Error {}

export async function getCachedSoil(lat: number, lon: number): Promise<SoilProfile> {
  const key = `${lat},${lon}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) return hit.soil;
  cache.delete(key);

  const existing = pending.get(key);
  if (existing) return existing;

  // Respect ISRIC's beta REST limit (per process). Keep weather available.
  while (requestTimes.length && requestTimes[0] <= now - 60_000) requestTimes.shift();
  if (requestTimes.length >= 5) throw new SoilRateLimit("SoilGrids request limit reached");
  requestTimes.push(now);

  const task = fetchSoil(lat, lon);
  pending.set(key, task);
  try {
    const soil = await task;
    // Partial results, including profiles with only organic carbon, must remain retryable.
    if (soil.ph != null && soil.clayPct != null && soil.sandPct != null) {
      if (cache.size >= MAX_ENTRIES) {
        const oldest = cache.keys().next().value;
        if (oldest != null) cache.delete(oldest);
      }
      cache.set(key, { soil, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return soil;
  } finally {
    pending.delete(key);
  }
}
