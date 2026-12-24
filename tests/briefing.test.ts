import test from "node:test";
import assert from "node:assert/strict";
import { briefingParagraphs, dailyBriefing, spokenReply } from "../src/lib/ai/briefing";
import { prepareReply } from "../src/lib/ai/questions";
import { ethiopianDay } from "../src/lib/ethiopianTime";
import { answerFor } from "../src/lib/ai/answer";
import { interpret } from "../src/lib/ai/intent";
import { crops, languages } from "../src/lib/language";
import { stageCheck, stages } from "../src/lib/agronomy/stages";
import type { ComputedFacts } from "../src/lib/facts";

const fetchedAt = "2026-12-24T04:05:00Z";
const facts: ComputedFacts = {
  daily: [
    { date: "2026-12-24", rainMm: 0, tMax: 26, tMin: 12, rainProb: 35 },
    { date: "2026-12-25", rainMm: 4.5, tMax: 19, tMin: 11, rainProb: 55 },
  ],
  rainTodayMm: 0, rainTodayProb: 35, rain7DaysMm: null, todayTemp: 26,
  todaySoilMoisturePct: 23.4, rainNext16Mm: null, longestDryRunDays: null,
  soilPh: null, soilClayPct: null, soilSandPct: null,
};

test("the daily briefing names the place, dates the forecast and distinguishes today from tomorrow", () => {
  const text = dailyBriefing({ facts, fetchedAt, place: "Bahir Dar Zuria", language: "en", crop: "Teff", stage: null });
  const spoken = spokenReply(text, "en", fetchedAt);
  assert.match(spoken, /Bahir Dar Zuria.*Thursday, Tahsas 15, 2019.*five minutes past one in the morning/);
  assert.match(spoken, /26 degrees Celsius.*12 degrees Celsius.*0 millimetres.*35 percent.*Tomorrow, 4.5 millimetres/);
  assert.match(spoken, /3 to 9 centimetres.*23.4 percent.*Teff.*seedbed/);
  assert.doesNotMatch(spoken, /°C|\bmm\b|%|2026-12|NaN|undefined/);
});

test("missing values never become zero and dates in individual answers are read in the Ethiopian calendar", () => {
  const missing = { ...facts, todaySoilMoisturePct: null,
    daily: [{ date: "2026-12-24", rainMm: null, rainProb: null, tMin: null, tMax: null }] };
  for (const language of languages) {
    const text = dailyBriefing({ facts: missing, fetchedAt, place: "Welmera", crop: "Wheat", stage: null, language });
    assert.doesNotMatch(text, /mm|ሚ.ሜ|°C|%|NaN|null|undefined/);
    const tomorrow = answerFor(interpret("Rain tomorrow?", facts.daily.map(row => row.date)), facts, "Maize", language);
    const speech = spokenReply(tomorrow, language, fetchedAt);
    assert.match(speech, /16.*2019.*4\.5/);
    assert.doesNotMatch(speech, /2026-12|°C|\bmm\b|%/);
  }
});

test("the panel keeps the spoken briefing intact and uses Ethiopian dates for weather replies", () => {
  const dates = facts.daily.map(row => row.date);
  for (const language of languages) {
    const context = { facts, fetchedAt, place: "Bahir Dar Zuria", language, crop: "Teff", stage: null } as const;
    const briefing = prepareReply(briefingParagraphs(context), "weather", language, fetchedAt);
    assert.equal(briefing.paragraphs.length, 4);
    assert.equal(briefing.spoken, spokenReply(dailyBriefing(context), language, fetchedAt));

    const rain = answerFor(interpret("Rain tomorrow?", dates), facts, "Teff", language);
    const reply = prepareReply([rain], "rain", language, fetchedAt);
    assert.ok(reply.paragraphs[0].includes(ethiopianDay(dates[1], language)));
    assert.match(reply.paragraphs[0], /4\.5.*55%/);
    assert.equal(reply.spoken, spokenReply(rain, language, fetchedAt));

    const plan = answerFor(interpret("Sow tomorrow?", dates), facts, "Teff", language, null,
      { start: dates[0], end: dates[1] });
    const planting = prepareReply([plan], "planting", language, fetchedAt);
    assert.ok(planting.paragraphs[0].includes(dates[1]));
    assert.doesNotMatch(planting.spoken, /2026-12/);
  }
});

test("localized stage checks remain audible and fit the speech endpoint", () => {
  for (const language of languages) {
    for (const crop of crops) {
      for (const stage of stages) {
        const text = dailyBriefing({ facts, fetchedAt, place: "Bahir Dar Zuria", language, crop, stage });
        assert.ok(text.includes(stageCheck(crop, stage, language)));
        const speech = spokenReply(text, language, fetchedAt);
        assert.ok(speech.length <= 1000);
        assert.doesNotMatch(speech, /https?:|°C|%|\bmm\b/);
      }
    }
  }
});
