export interface DailyWeather {
  date: string;
  /** Total modeled precipitation. An absent reading is not a dry day. */
  rainMm: number | null;
  tMax: number | null;
  tMin: number | null;
  et0: number | null;
  /** Water volume fraction at 3–9 cm, sampled at 15:00 East Africa Time. */
  soilMoisture: number | null;
  /** Peak hourly precipitation probability for this date, in percent. */
  rainProb: number | null;
  isForecast: boolean;
  fetchedAt: string;
}

export interface SoilProfile {
  source: "soilgrids" | "isdasoil" | null;
  ph: number | null;
  clayPct: number | null;
  sandPct: number | null;
  organicCarbon: number | null;
}

export interface Conditions {
  lat: number;
  lon: number;
  past: DailyWeather[];
  forecast: DailyWeather[];
  soil: SoilProfile;
  fetchedAt: string;
}
