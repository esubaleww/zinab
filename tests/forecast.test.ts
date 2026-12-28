import assert from "node:assert/strict";
import test from "node:test";
import { forecastPeriod, type ComputedFacts } from "../src/lib/facts";
import { ethiopianDay } from "../src/lib/ethiopianTime";
import { answerFor } from "../src/lib/ai/answer";
import { interpret } from "../src/lib/ai/intent";
import { spokenReply } from "../src/lib/ai/briefing";
import { PRESETS } from "../src/lib/presets";
import samples from "../data/town-soil.json";

const daily = Array.from({ length: 16 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 8, 10 + i)).toISOString().slice(0, 10),
  rainMm: i === 1 ? 2.5 : i === 6 ? 10 : 0, rainProb: 0,
  tMin: i === 2 ? -2 : 12, tMax: i === 5 ? 30 : 23,
}));

test("the forecast switch changes the total, longest stretch and temperature scale together", () => {
  const five = forecastPeriod(daily, 5);
  assert.equal(five.days.length, 5);
  assert.deepEqual(five.rain, { total: 2.5, longest: 3 });
  assert.deepEqual(five.range, { low: -2, high: 23 });
  const full = forecastPeriod(daily, 16);
  assert.deepEqual(full.rain, { total: 12.5, longest: 9 });
  assert.deepEqual(full.range, { low: -2, high: 30 });
  const gap = daily.map((row, i) => i === 6 ? { ...row, rainMm: null } : row);
  assert.equal(forecastPeriod(gap, 16).rain, null);
  assert.deepEqual(forecastPeriod(gap, 5).rain, five.rain);
  assert.equal(forecastPeriod(gap.slice(0, 4), 5).rain, null);
  const noTemperatures = daily.map(row => ({ ...row, tMin: null, tMax: null, rainMm: 0 }));
  assert.equal(forecastPeriod(noTemperatures, 5).range, null);
  assert.deepEqual(forecastPeriod(noTemperatures, 5).rain, { total: 0, longest: 5 });
});

test("forecast labels cross Ethiopian New Year without changing the planner's day keys", () => {
  assert.equal(ethiopianDay(daily[0].date, "en", true), "Pagume 5");
  assert.equal(ethiopianDay(daily[1].date, "am", true), "መስከረም 1");
  assert.equal(ethiopianDay(daily[1].date, "om", true), "Fulbaana 1");
  assert.equal(daily[1].date, "2026-09-11");
});

test("the static iSDAsoil pixels match the exact public presets and plausible units", () => {
  assert.deepEqual(samples.depthCm, [0, 20]);
  assert.deepEqual(samples.towns.map(({ id, lat, lon }) => ({ id, lat, lon })),
    PRESETS.map(({ id, lat, lon }) => ({ id, lat, lon })));
  for (const { ph, sandPct, clayPct } of samples.towns) {
    assert.ok(ph > 0 && ph <= 14);
    assert.ok(sandPct >= 0 && clayPct >= 0 && sandPct + clayPct <= 100);
  }
});

test("spoken and written soil answers use the profile depth and distinguish zero from a missing value", () => {
  const facts: ComputedFacts = {
    daily, rainTodayMm: 0, rainTodayProb: 0, rain7DaysMm: null, todayTemp: 23,
    todaySoilMoisturePct: 17.4, rainNext16Mm: 12.5, longestDryRunDays: 9,
    soilSource: "isdasoil", soilPh: 7, soilClayPct: 31, soilSandPct: 35,
  };
  const dates = daily.map(d => d.date);
  for (const [language, question] of [["en","Clay?"], ["am","አሸዋ?"], ["om","Suphee?"]] as const) {
    const intent = interpret(question, dates);
    assert.equal(intent.topic, "soil");
    const answer = answerFor(intent, facts, "Teff", language);
    assert.match(answer, /17\.4%.*20.*7\.0.*31%.*35%/);
    const spoken = spokenReply(answer, language, "2026-09-10T12:00:00Z");
    assert.match(spoken, /17\.4.*20.*7\.0.*31.*35/);
    assert.ok(answer.includes("iSDAsoil") && spoken.includes("iSDAsoil"));
  }
  const partial = answerFor(interpret("Sand?", dates),
    { ...facts, soilSource: "soilgrids", soilSandPct: null, soilClayPct: 0 }, "Teff", "en");
  assert.match(partial, /SoilGrids.*5 cm.*Clay 0%.*Sand unavailable/);
});
