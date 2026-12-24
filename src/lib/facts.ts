import type { Conditions, DailyWeather } from "./types";
import type { IconName } from "@/components/Icon";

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
    soilClayPct: cond.soil.clayPct,
    soilSandPct: cond.soil.sandPct,
  };
}

export function pickDayIcon(day: DayFacts): IconName {
  if (day.rainMm == null) return "cloud";
  if (day.rainMm >= 5) return "rain";
  if (day.rainMm >= 1 || (day.rainProb ?? 0) >= 50) return "cloud";
  return "sun";
}

export function formatDayShort(dateStr: string, index: number): string {
  if (index === 0) return "Today";
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    timeZone: "Africa/Addis_Ababa",
  });
}
