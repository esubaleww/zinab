export type Place = { name: string; lat: number; lon: number };
export type SearchResult = Place & { displayName: string };

// A map extent, not a political boundary. Search also uses the ET country filter.
export const SERVICE_BOUNDS: [[number, number], [number, number]] = [
  [3, 32.9],
  [15, 48],
];

export function inServiceArea(lat: number, lon: number) {
  const [[south, west], [north, east]] = SERVICE_BOUNDS;
  return Number.isFinite(lat) && Number.isFinite(lon) &&
    lat >= south && lat <= north && lon >= west && lon <= east;
}

// Name the point directly instead of sending device coordinates to a geocoder.
export function pointPlace(lat: number, lon: number): Place | null {
  if (!inServiceArea(lat, lon)) return null;
  return {
    name: `${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E`,
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
  };
}

export function samePoint(a: Place, b: Place) {
  return a.lat === b.lat && a.lon === b.lon;
}

export function parseSavedPlaces(raw: string | null): Place[] {
  if (!raw) return [];
  try {
    const values: unknown = JSON.parse(raw);
    if (!Array.isArray(values)) return [];
    const places: Place[] = [];
    for (const value of values) {
      if (!value || typeof value.name !== "string" || !value.name.trim() ||
        value.name.length > 160 || !inServiceArea(value.lat, value.lon) ||
        places.some((p) => samePoint(p, value))) continue;
      places.push({ name: value.name, lat: value.lat, lon: value.lon });
    }
    return places;
  } catch {
    return [];
  }
}
