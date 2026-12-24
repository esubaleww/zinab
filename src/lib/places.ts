import { translator, type Language } from "./language";
import type { District } from "./woredas";

export type Place = {
  name: string;
  lat: number;
  lon: number;
  field?: true;
  displayName?: string;
};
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

export function coordinates({ lat, lon }: Pick<Place, "lat" | "lon">) {
  return `${lat.toFixed(5)}° N, ${lon.toFixed(5)}° E`;
}

export function pointPlace(lat: number, lon: number): Place | null {
  if (!inServiceArea(lat, lon)) return null;
  return { field: true, name: coordinates({ lat, lon }), lat, lon };
}

export function placeLabel(place: Place, district: District | null | undefined, language: Language) {
  const t = translator(language);
  const name = place.field
    ? district?.woreda ?? t("Selected field", "የተመረጠ ማሳ", "Lafa filatame")
    : place.name;
  if (!district) {
    const detail = district === undefined
      ? t("Finding district…", "ወረዳውን በመፈለግ ላይ…", "Aanaa barbaadaa jirra…")
      : t("District unavailable", "የወረዳ መረጃ የለም", "Odeeffannoon aanaa hin jiru");
    return { name, detail };
  }
  const { woreda, zone, region } = district;
  const kind = /sub city$/i.test(woreda)
    ? t("Sub-city", "ክፍለ ከተማ", "Kutaa magaalaa")
    : t("Woreda", "ወረዳ", "Aanaa");
  const context = [...new Set([woreda, zone, region])].filter(part => part !== name && part !== woreda + " Admin");
  return { name, detail: [kind, ...context].join(" · ") };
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
      const item: Place = { name: value.name, lat: value.lat, lon: value.lon };
      // Old GPS and map bookmarks stored only their formatted coordinates.
      if (value.field === true || /^\d+\.\d+° N, \d+\.\d+° E$/.test(value.name)) item.field = true;
      if (typeof value.displayName === "string" && value.displayName.length <= 500) {
        item.displayName = value.displayName;
      }
      places.push(item);
    }
    return places;
  } catch {
    return [];
  }
}
