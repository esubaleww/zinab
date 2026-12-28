import { fetchForecast } from "../connectors/openMeteo";
import { getSoil } from "./soil";
import { ethiopiaDate, FORECAST_DAYS, HISTORY_DAYS } from "../facts";
import type { Conditions, DailyWeather, SoilProfile } from "../types";

const EMPTY_SOIL: SoilProfile = {
  source: null,
  ph: null,
  clayPct: null,
  sandPct: null,
  organicCarbon: null,
};

export async function getConditions(lat: number, lon: number, weatherOnly = false): Promise<Conditions> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    throw new Error("Invalid coordinates");
  }
  const [weather, soil] = await Promise.all([
    fetchForecast(lat, lon),
    weatherOnly ? EMPTY_SOIL : getSoil(lat, lon).catch(() => EMPTY_SOIL),
  ]);

  const now = new Date();
  const fetchedAt = now.toISOString();
  const today = Date.parse(ethiopiaDate(now));
  const byDate = new Map(weather.map(day => [day.date, day]));

  // Index by local date. A skipped day must never shift tomorrow's forecast.
  const dayAt = (offset: number): DailyWeather => {
    const date = new Date(today + offset * 86_400_000).toISOString().slice(0, 10);
    const day = byDate.get(date);
    const isForecast = offset >= 0;
    return day ? { ...day, isForecast } : {
      date,
      rainMm: null,
      rainProb: null,
      tMax: null,
      tMin: null,
      et0: null,
      soilMoisture: null,
      isForecast,
      fetchedAt,
    };
  };

  const past = Array.from({ length: HISTORY_DAYS }, (_, i) => dayAt(i - HISTORY_DAYS));
  const forecast = Array.from({ length: FORECAST_DAYS }, (_, i) => dayAt(i));
  const hasWeather = forecast.some(day =>
    day.rainMm != null || day.rainProb != null || day.tMax != null || day.tMin != null,
  );
  if (!hasWeather) throw new Error("No usable forecast for these dates");

  return { lat, lon, past, forecast, soil, fetchedAt };
}
