import type { Conditions, DailyWeather } from "./types";

export const FORECAST_DAYS = 16;
export const HISTORY_DAYS = 7;

const localDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Addis_Ababa",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function ethiopiaDate(now = new Date()): string {
  return localDate.format(now);
}

type DayFacts = Pick<DailyWeather, "date" | "rainMm" | "rainProb" | "tMax" | "tMin">;

export interface ComputedFacts {
  daily: DayFacts[];
  rainTodayMm: number | null;
  rainTodayProb: number | null;
  rain7DaysMm: number | null;
  todayTemp: number | null;
  todaySoilMoisturePct: number | null;
  rainNext16Mm: number | null;
  longestDryRunDays: number | null;
  soilPh: number | null;
  soilSource?: Conditions["soil"]["source"];
  soilClayPct: number | null;
  soilSandPct: number | null;
}

export function precipitation(days: Pick<DailyWeather, "rainMm">[], expectedDays: number) {
  if (days.length !== expectedDays) return null;
  let total = 0;
  let longest = 0;
  let run = 0;
  for (const { rainMm } of days) {
    // A missing day can change both the total and the longest run.
    if (rainMm == null || !Number.isFinite(rainMm) || rainMm < 0) return null;
    total += rainMm;
    run = rainMm < 1 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return { total: Number(total.toFixed(2)), longest };
}

export function computeFacts(cond: Conditions): ComputedFacts {
  const daily = cond.forecast.map(({ date, rainMm, rainProb, tMax, tMin }) => ({
    date, rainMm, rainProb, tMax, tMin,
  }));
  const today = cond.forecast[0];
  const water = today?.soilMoisture;
  const past = precipitation(cond.past.slice(-HISTORY_DAYS), HISTORY_DAYS);
  const forecast = precipitation(cond.forecast, FORECAST_DAYS);

  return {
    daily,
    rain7DaysMm: past?.total ?? null,
    rainTodayMm: today?.rainMm ?? null,
    rainTodayProb: today?.rainProb ?? null,
    todayTemp: today?.tMax ?? null,
    todaySoilMoisturePct: water == null ? null : Math.round(water * 1000) / 10,
    rainNext16Mm: forecast?.total ?? null,
    longestDryRunDays: forecast?.longest ?? null,
    soilPh: cond.soil.ph,
    soilSource: cond.soil.source,
    soilClayPct: cond.soil.clayPct,
    soilSandPct: cond.soil.sandPct,
  };
}

export function forecastPeriod(daily: DayFacts[], count: number) {
  const days = daily.slice(0, count);
  const temperatures = days.flatMap(day => [day.tMin, day.tMax]).filter(value => value != null);
  const range = temperatures.length ? { low: Math.min(...temperatures), high: Math.max(...temperatures) } : null;
  return { days, range, rain: precipitation(days, count) };
}
