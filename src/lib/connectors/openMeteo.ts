import { z } from "zod";
import { ethiopiaDate, FORECAST_DAYS, HISTORY_DAYS } from "../facts";
import type { DailyWeather } from "../types";

const BASE = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE = "https://archive-api.open-meteo.com/v1/archive";
const TIMEZONE = "Africa/Addis_Ababa";

const series = z.array(z.unknown()).catch([]);
const weather = z.object({
  utc_offset_seconds: z.literal(10800).optional(),
  daily_units: z.object({
    precipitation_sum: z.literal("mm").optional(),
    temperature_2m_max: z.literal("°C").optional(),
    temperature_2m_min: z.literal("°C").optional(),
    precipitation_probability_max: z.literal("%").optional(),
    et0_fao_evapotranspiration: z.literal("mm").optional(),
  }).optional(),
  daily: z.object({
    time: z.array(z.iso.date()).min(1),
    precipitation_sum: series,
    temperature_2m_max: series,
    temperature_2m_min: series,
    precipitation_probability_max: series,
    et0_fao_evapotranspiration: series,
  }),
  hourly_units: z.object({ soil_moisture_3_to_9cm: z.string().optional() }).optional(),
  hourly: z.object({
    time: z.array(z.string()),
    soil_moisture_3_to_9cm: series,
  }).nullish().catch(null),
});

function reading(value: unknown, min: number, max = Infinity): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max
    ? value
    : null;
}

async function requestWeather(url: string, historical: boolean): Promise<DailyWeather[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`Open-Meteo failed (${res.status})`);

  const { daily, hourly, hourly_units } = weather.parse(await res.json());
  if (new Set(daily.time).size !== daily.time.length) {
    throw new Error("Duplicate weather date");
  }

  const moisture = new Map<string, number | null>();
  const unit = hourly_units?.soil_moisture_3_to_9cm;
  if (hourly && (!unit || unit === "m³/m³") &&
      hourly.time.length === hourly.soil_moisture_3_to_9cm.length) {
    hourly.time.forEach((time, i) => {
      if (time.endsWith("T15:00")) {
        moisture.set(time.slice(0, 10), reading(hourly.soil_moisture_3_to_9cm[i], 0, 1));
      }
    });
  }

  const now = new Date();
  const today = ethiopiaDate(now);
  const fetchedAt = now.toISOString();
  return daily.time.map((date, i) => {
    // If a column is shorter than its dates we cannot know which day is missing.
    const at = (values: unknown[]) => values.length === daily.time.length ? values[i] : null;
    const high = reading(at(daily.temperature_2m_max), -100, 100);
    const low = reading(at(daily.temperature_2m_min), -100, 100);
    const inverted = high != null && low != null && high < low;
    return {
      date,
      rainMm: reading(at(daily.precipitation_sum), 0),
      tMax: inverted ? null : high,
      tMin: inverted ? null : low,
      et0: reading(at(daily.et0_fao_evapotranspiration), 0),
      soilMoisture: moisture.get(date) ?? null,
      rainProb: reading(at(daily.precipitation_probability_max), 0, 100),
      isForecast: !historical && date >= today,
      fetchedAt,
    };
  });
}

export async function fetchForecast(lat: number, lon: number): Promise<DailyWeather[]> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily: [
      "precipitation_sum",
      "precipitation_probability_max",
      "temperature_2m_max",
      "temperature_2m_min",
      "et0_fao_evapotranspiration",
    ].join(","),
    hourly: "soil_moisture_3_to_9cm",
    timezone: TIMEZONE,
    past_days: String(HISTORY_DAYS),
    forecast_days: String(FORECAST_DAYS),
  });
  return requestWeather(`${BASE}?${params}`, false);
}

export async function fetchHistorical(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
): Promise<DailyWeather[]> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    start_date: startDate,
    end_date: endDate,
    daily: "precipitation_sum,temperature_2m_max,temperature_2m_min",
    timezone: TIMEZONE,
  });
  return requestWeather(`${ARCHIVE}?${params}`, true);
}
