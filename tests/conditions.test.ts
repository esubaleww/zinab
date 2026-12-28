import assert from "node:assert/strict";
import test from "node:test";
import { fetchForecast, fetchHistorical } from "../src/lib/connectors/openMeteo";
import { getCachedSoil } from "../src/lib/connectors/soilCache";
import { computeFacts, ethiopiaDate } from "../src/lib/facts";
import { getConditions } from "../src/lib/services/conditions";

function date(offset: number) {
  return new Date(Date.parse(ethiopiaDate()) + offset * 86_400_000).toISOString().slice(0, 10);
}

function forecast(days = Array.from({ length: 23 }, (_, i) => i - 7)) {
  return {
    daily: {
      time: days.map(date),
      precipitation_sum: days.map((): number | null => 0),
      precipitation_probability_max: days.map(() => 0),
      temperature_2m_max: days.map(() => 26),
      temperature_2m_min: days.map(() => 12),
    },
    hourly: {
      time: [date(0) + "T14:00", date(0) + "T15:00"],
      soil_moisture_3_to_9cm: [0.5, 0.246],
    },
  };
}

const soil = {
  properties: {
    layers: [
      { name: "phh2o", depths: [
        { label: "5-15cm", values: { mean: 80 } },
        { label: "0-5cm", values: { mean: 61 } },
      ] },
      { name: "clay", depths: [{ label: "0-5cm", values: { mean: 321 } }] },
      { name: "sand", depths: [{ label: "0-5cm", values: { mean: 368 } }] },
    ],
  },
};

test("the calendar rolls at Ethiopian midnight, including on New Year's Day", () => {
  assert.equal(ethiopiaDate(new Date("2026-12-31T20:59:59Z")), "2026-12-31");
  assert.equal(ethiopiaDate(new Date("2026-12-31T21:00:00Z")), "2027-01-01");
});

test("a real zero survives aggregation and volumetric moisture keeps its own units", async t => {
  const data = forecast();
  data.daily.precipitation_sum[8] = 12;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.ok(init.signal);
    if (url.includes("isric.org")) return Response.json(soil);
    assert.equal(new URL(url).searchParams.get("timezone"), "Africa/Addis_Ababa");
    return Response.json(data);
  });
  const conditions = await getConditions(11.59, 37.39);
  const facts = computeFacts(conditions);
  assert.equal(facts.daily.length, 16);
  assert.equal(facts.daily[1].date, date(1));
  assert.equal(facts.daily[1].rainMm, 12);
  assert.equal(facts.rainTodayMm, 0);
  assert.equal(facts.rainTodayProb, 0);
  assert.equal(facts.rain7DaysMm, 0);
  assert.equal(facts.rainNext16Mm, 12);
  assert.equal(facts.longestDryRunDays, 14);
  assert.equal(facts.todaySoilMoisturePct, 24.6);
  assert.equal(facts.soilSource, "soilgrids");
  assert.equal(facts.soilPh, 6.1);
  assert.equal(facts.soilClayPct, 32.1);
  assert.equal(facts.soilSandPct, 36.8);
});

test("gaps retain their date and break totals, with weather available during soil outages", async t => {
  const data = forecast([-1, 0, 2]);
  data.daily.precipitation_sum = [null, null, 4];
  data.daily.precipitation_probability_max[1] = 110;
  data.hourly.soil_moisture_3_to_9cm[1] = -1;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.includes("isric.org")) throw new Error("Soil timeout");
    return Response.json(data);
  });
  const facts = computeFacts(await getConditions(7.671, 36.83));
  assert.equal(facts.daily[1].date, date(1));
  assert.equal(facts.daily[1].rainMm, null);
  assert.equal(facts.daily[2].rainMm, 4);
  assert.equal(facts.rainTodayMm, null);
  assert.equal(facts.rainTodayProb, null);
  assert.equal(facts.todaySoilMoisturePct, null);
  assert.equal(facts.soilSource, null);
  assert.equal(facts.soilPh, null);
  assert.equal(facts.rain7DaysMm, null);
  assert.equal(facts.rainNext16Mm, null);
  assert.equal(facts.longestDryRunDays, null);
});

test("one missing precipitation value invalidates its complete period", async t => {
  const data = forecast();
  data.daily.precipitation_sum[8] = null;
  data.daily.precipitation_sum[4] = -1;
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  const facts = computeFacts(await getConditions(11.59, 37.39));
  assert.equal(facts.rainTodayMm, 0);
  assert.equal(facts.rainNext16Mm, null);
  assert.equal(facts.longestDryRunDays, null);
  assert.equal(facts.rain7DaysMm, null);
});

test("reject stale or duplicate dates and incorrect units, never shift malformed columns", async t => {
  let payload: unknown = forecast([-2, -1]);
  t.mock.method(globalThis, "fetch", async () => Response.json(payload));
  await assert.rejects(getConditions(11.59, 37.39), /No usable forecast/);
  payload = forecast([0, 0]);
  await assert.rejects(fetchForecast(11.59, 37.39), /Duplicate weather date/);
  payload = { ...forecast(), daily_units: { precipitation_sum: "inch" } };
  await assert.rejects(fetchForecast(11.59, 37.39));
  payload = { daily: { time: [date(-2), date(-1)], precipitation_sum: [4] } };
  const days = await fetchHistorical(11.59, 37.39, date(-2), date(-1));
  assert.deepEqual(days.map(day => day.rainMm), [null, null]);
});

test("soil requests coalesce, stay bound to their coordinates, expire and respect the limit", async t => {
  let now = Date.now() + 60_001;
  t.mock.method(Date, "now", () => now);
  const provider = t.mock.method(globalThis, "fetch", async () => Response.json(soil));
  await Promise.all([getCachedSoil(8.75, 38.98), getCachedSoil(8.75, 38.98)]);
  await getCachedSoil(8.75, 38.98);
  assert.equal(provider.mock.callCount(), 1);
  await getCachedSoil(8.751, 38.98);
  assert.equal(provider.mock.callCount(), 2);
  now += 86_400_000;
  await getCachedSoil(8.75, 38.98);
  assert.equal(provider.mock.callCount(), 3);
  for (let i = 0; i < 4; i++) await getCachedSoil(9 + i, 38.98);
  await assert.rejects(getCachedSoil(13.5, 39.47), /limit/);
});
