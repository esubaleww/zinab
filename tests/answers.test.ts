import test from "node:test";
import assert from "node:assert/strict";
import { answerFor } from "../src/lib/ai/answer";
import { interpret } from "../src/lib/ai/intent";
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

test("text API accepts only questions, never client-provided facts", async () => {
  const post = (body: object) => POST(new Request("http://localhost/api/text-ask", {method:"POST",body:JSON.stringify(body)}));
  assert.equal((await post({text:"Rain?",facts})).status,400);
  assert.equal((await post({text:"z".repeat(361)})).status,400);
  assert.deepEqual(await (await post({text:"Rain tomorrow?"})).json(), {topic:"rain"});
});
