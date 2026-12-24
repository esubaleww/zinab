import assert from "node:assert/strict";
import test from "node:test";
import { stageCheck, stageLabel, stageMarker, stages } from "../src/lib/agronomy/stages";
import { crops, languages } from "../src/lib/language";

test("every crop has a visible marker and a distinct field check at each stage", () => {
  assert.deepEqual([...stages], [
    "planning", "emergence", "vegetative", "flowering", "grainFill", "maturity",
  ]);
  for (const language of languages) {
    const labels = stages.map(stage => stageLabel(stage, language));
    assert.equal(new Set(labels).size, stages.length);
    for (const crop of crops) {
      const markers = stages.map(stage => stageMarker(crop, stage, language));
      const checks = stages.map(stage => stageCheck(crop, stage, language));
      assert.equal(new Set(markers).size, stages.length);
      assert.equal(new Set(checks).size, stages.length);
      for (const copy of [...labels, ...markers, ...checks]) {
        assert.ok(copy.trim());
        assert.equal(/\p{Script=Ethiopic}/u.test(copy), language === "am");
        assert.doesNotMatch(copy, /\d|%|plant now|harvest now|safe to sow/i);
      }
    }
    for (const stage of stages) {
      const checks = crops.map(crop => stageCheck(crop, stage, language));
      assert.equal(new Set(checks).size, crops.length);
    }
  }
});

test("Oromo stage copy does not fall back to English", () => {
  for (const stage of stages) {
    assert.notEqual(stageLabel(stage, "om"), stageLabel(stage, "en"));
    for (const crop of crops) {
      assert.notEqual(stageMarker(crop, stage, "om"), stageMarker(crop, stage, "en"));
      assert.notEqual(stageCheck(crop, stage, "om"), stageCheck(crop, stage, "en"));
    }
  }
});

test("flowering signs distinguish cereals, including barley's hidden flowers", () => {
  assert.match(stageMarker("Maize", "flowering", "en"), /silks/);
  assert.match(stageMarker("Wheat", "flowering", "en"), /pollen sacs/);
  assert.match(stageMarker("Barley", "flowering", "en"), /hidden/);
  assert.match(stageMarker("Sorghum", "flowering", "en"), /tip/);
  assert.match(stageMarker("Teff", "flowering", "en"), /branches/);
  assert.match(stageCheck("Teff", "emergence", "en"), /surface moisture/);
  assert.match(stageCheck("Maize", "maturity", "en"), /grain moisture separately/);
});
