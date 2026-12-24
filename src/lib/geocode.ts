import { z } from "zod";
import type { Language } from "./language";
import { inServiceArea, type SearchResult } from "./places";

const entry = z.object({
  name: z.string().trim().min(1).max(160),
  display_name: z.string().trim().min(1),
  address: z.object({ country_code: z.literal("et") }),
  lat: z.string().transform(Number),
  lon: z.string().transform(Number),
});

export function parseSearchResults(data: unknown): SearchResult[] {
  if (!Array.isArray(data)) throw new Error("Invalid response");
  const results: SearchResult[] = [];
  for (const item of data) {
    const parsed = entry.safeParse(item);
    if (!parsed.success) continue;
    const { name, display_name, lat, lon } = parsed.data;
    if (inServiceArea(lat, lon)) {
      results.push({ name, displayName: display_name, lat, lon });
    }
  }
  if (data.length && !results.length) throw new Error("Invalid places");
  return results;
}

// One process for the pilot. Multi-instance deployments must share a limiter
// or switch providers. https://operations.osmfoundation.org/policies/nominatim/
const cache = new Map<string, { expires: number; results: SearchResult[] }>();
let nextRequestAt = 0;

export async function searchPlaces(query: string, language: Language) {
  const key = `${language}/${query.toLowerCase()}`;
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return cached.results;
  if (now < nextRequestAt) return null;
  nextRequestAt = now + 1000;

  const url = new URL(
    process.env.NOMINATIM_SEARCH_URL || "https://nominatim.openstreetmap.org/search",
  );
  url.search = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "6",
    countrycodes: "et",
    featureType: "settlement",
    "accept-language": language,
  }).toString();
  const response = await fetch(url, {
    headers: { "User-Agent": "Zinab/1.0 (+https://github.com/esubaleww/zinab)" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Search unavailable");

  const results = parseSearchResults(await response.json());
  if (cache.size >= 256) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { expires: now + 86_400_000, results });
  return results;
}
