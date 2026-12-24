import test from "node:test";
import assert from "node:assert/strict";
import { answerFor } from "../src/lib/ai/answer";
import { interpret } from "../src/lib/ai/intent";
import { quickQuestions } from "../src/lib/ai/questions";
import { crops, forecastDate, languages, type Language } from "../src/lib/language";
import type { ComputedFacts } from "../src/lib/facts";
import { POST } from "../src/app/api/text-ask/route";
import { stageCheck, stageMarker } from "../src/lib/agronomy/stages";

function forecast(tomorrow: number | null): ComputedFacts {
  const daily = Array.from({length:16}, (_, i) => ({
    date: new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0,10),
    rainMm: i === 1 ? tomorrow : i === 2 ? 12 - (tomorrow ?? 0) : 1,
    rainProb: 45, tMax:26, tMin:11,
  }));
  return {
    daily, rainTodayMm:1, rainTodayProb:45, rain7DaysMm:7,
    todayTemp:26, todaySoilMoisturePct:null, soilPh:null, soilSandPct:null,
    soilClayPct:null, rainNext16Mm:tomorrow == null ? null : 26, longestDryRunDays:1,
  };
}
const facts = forecast(12);
const dates = facts.daily.map(d => d.date);
function ask(q: string, data = facts, language: Language = "en") {
  return answerFor(interpret(q, dates), data, "Teff", language);
}

test("every quick question resolves locally to the same topic and date in all languages", () => {
  for (const language of languages) {
    const prompts = quickQuestions(language);
    assert.deepEqual(prompts.map(({ text }) => {
      const { topic, day, period } = interpret(text, dates);
      return [topic, day, period];
    }), [
      ["rain", 1, "day"], ["soil", 0, "day"], ["planting", 0, "next16"], ["growth", 0, "day"],
    ]);
    assert.match(ask(prompts[0].text, facts, language), /2026-12-25.*12 (mm|ሚ\.ሜ)/);
  }
});

test("Oromo questions distinguish jiraa from a month and recognize today's forecast", () => {
  assert.match(ask("Roobni jiraa?"), /2026-12-24.*1 mm/);
  assert.match(ask("Ji’a dhufu roobni jiraa?"), /time period/);
  assert.match(ask("Ji'a dhufu roobni jiraa?"), /time period/);
  assert.equal(interpret("Tilmaama har’aa", dates).topic, "weather");
});

test("identical totals with opposite tomorrow forecasts give different answers", () => {
  const question = "Will it rain tomorrow?";
  assert.match(ask(question), /2026-12-25.*12 mm/);
  assert.match(ask(question,forecast(0)), /2026-12-25.*0 mm/);
  assert.doesNotMatch(ask(question,forecast(null)), /\d+ mm/);
  assert.match(ask("Rain on 2026-12-26?"), /2026-12-26.*0 mm/);
  assert.match(ask("Will it rain Friday?"), /2026-12-25.*12 mm/);
  assert.doesNotMatch(ask("Rain on 2027-06-15?"), /\d+ mm/);
});

test("dates, units and time periods stay bound to their measurements", () => {
  assert.match(ask("How much rain today?"), /1 mm/);
  assert.doesNotMatch(ask("How much rain today?"), /26 mm/);
  assert.match(ask("How warm tomorrow?"), /26°C/);
  assert.match(ask("Rain past 7 days?"), /7 mm/);
  assert.match(ask("Rain next 7 days?"), /17 mm/);
  assert.match(ask("Rain next 16 days?"), /26 mm/);
  assert.doesNotMatch(ask("Moisture?"), /0%/);
  assert.doesNotMatch(ask("Rain next 7 days?", forecast(null)), /\d+ mm/);
});

test("uncertain times and unsupported questions do not silently use today's rain", () => {
  for (const q of ["Rain last 16 days?", "Rain tomorrow morning?", "Rain today or tomorrow?",
    "Will it rain on Sunday next week?", "Rain in three days?", "Rain next month?", "Grain price?"]) {
    assert.doesNotMatch(ask(q), /\d+ mm/, q);
  }
  assert.equal(interpret("What is my grain worth?", dates).topic, "unknown");
  assert.equal(interpret("Is my field dry?", dates, "unknown").topic, "unknown");
});

test("localized questions render measurements without translating numbers", () => {
  assert.match(ask("ነገ ዝናብ ይዘንባል?",facts,"am"), /12 ሚ.ሜ/);
  assert.match(ask("Boru roobni ni roobaa?",facts,"om"), /Roobni 12 mm/);
  assert.match(ask("Jimaata roobni ni jiraa?",facts,"om"), /Roobni 12 mm/);
  assert.match(ask("አርብ ዝናብ ይዘንባል?",facts,"am"), /12 ሚ.ሜ/);
  assert.equal(forecastDate("2026-12-25","om"), "Jimaata, Mudde 25");
  for (const language of languages) {
    const checks = crops.map(crop => answerFor(interpret("Should I plant?", dates), facts, crop, language));
    assert.equal(new Set(checks).size, crops.length);
    for (const answer of checks) assert.doesNotMatch(answer,/low risk|good conditions/i);
  }
});

test("a named crop cannot silently receive another crop's field check", () => {
  assert.match(ask("Should I plant maize?"), /selected crop is Teff/);
  assert.match(ask("Should I plant teff?"), /seedbed/);
  assert.match(ask("በቆሎ ልዝራ?", facts, "am"), /ጤፍ/);
  assert.match(ask("Garbuu nan facaasa?", facts, "om"), /Xaafii/);
});

test("growth questions use field observations and never project a future stage", () => {
  const intent = interpret("What stage is my maize at?", dates);
  assert.match(answerFor(intent, facts, "Maize", "en"), /Select a growth stage/);
  assert.match(answerFor(intent, facts, "Wheat", "en"), /selected crop is Wheat/);
  assert.match(ask("What growth stage tomorrow?"), /time period/);
  assert.ok(ask("What does flowering look like?").includes(stageMarker("Teff", "flowering", "en")));
  for (const [language, question] of [["en","Growth stage?"], ["om","Sadarkaa guddinaa?"], ["am","የዕድገት ደረጃ?"]] as const) {
    for (const crop of crops) {
      const reply = answerFor(interpret(question, dates), facts, crop, language, "grainFill");
      assert.ok(reply.includes(stageMarker(crop, "grainFill", language)));
      assert.ok(reply.includes(stageCheck(crop, "grainFill", language)));
    }
  }
});

test("sowing answers report only the overlap for the requested day or period", () => {
  const range = { start: dates[1], end: dates[8] };
  const plan = (q: string, data = facts) => answerFor(interpret(q, dates), data, "Teff", "en", null, range);
  assert.match(plan("My planting window?"), /2026-12-25 – 2027-01-01.*18 mm/);
  assert.match(plan("Sow this week?"), /2026-12-25 – 2026-12-30.*16 mm/);
  assert.match(plan("Can I plant today?"), /Outside your dates/);
  assert.doesNotMatch(plan("Can I plant today?"), /\d+ mm/);
  assert.match(plan("Sow tomorrow?"), /Tomorrow.*Within your dates.*12 mm/);
  assert.match(plan("Plant on 2026-12-26?"), /Within your dates.*0 mm/);
  assert.match(plan("Sow next month?"), /time period/);
  assert.match(plan("Should I plant maize?"), /selected crop is Teff/);
  assert.match(plan("Should I plant?", forecast(null)), /unavailable/);
  assert.doesNotMatch(plan("Should I plant?", forecast(null)), /\d+ mm/);
  assert.match(plan("Should I irrigate tomorrow?"), /12 mm/);
  assert.doesNotMatch(plan("Should I irrigate tomorrow?"), /your dates|sowing dates|window/);
});

test("sowing prompts, dates and stage conflicts are localized without automatic recommendations", () => {
  const range = { start: dates[0], end: dates[1] };
  for (const [language, question, entered, sown] of [
    ["en", "When should I sow?", "13 mm", "after sowing"],
    ["om", "Yeroo facaasaa?", "13 mm", "erga facaafamee booda"],
    ["am", "የመዝሪያ ጊዜ?", "13 ሚ.ሜ", "ከዘር በኋላ"],
  ] as const) {
    const intent = interpret(question, dates);
    assert.equal(intent.topic, "planting");
    const before = answerFor(intent, facts, "Teff", language, "planning", range);
    assert.ok(before.includes(entered));
    assert.ok(before.includes(dates[0]));
    assert.doesNotMatch(before, /plant now|ready to sow|safe to plant/i);
    assert.ok(before.length < 1000);
    const after = answerFor(intent, facts, "Teff", language, "emergence", range);
    assert.ok(after.includes(sown));
    assert.ok(!after.includes(dates[0]));
  }
  assert.match(ask("Should I plant?"), /Enter both dates/);
  assert.match(answerFor(interpret("Sow?", dates), facts, "Teff", "en", null,
    {start: dates[1], end: dates[0]}), /on or after/);
});

test("text API accepts only questions, never client-provided facts", async () => {
  const post = (body: object) => POST(new Request("http://localhost/api/text-ask", {method:"POST",body:JSON.stringify(body)}));
  assert.equal((await post({text:"Rain?",facts})).status,400);
  assert.equal((await post({text:"z".repeat(361)})).status,400);
  assert.deepEqual(await (await post({text:"Rain tomorrow?"})).json(), {topic:"rain"});
});
