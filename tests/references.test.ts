import assert from "node:assert/strict";
import test from "node:test";
import { referenceCalendars } from "../src/lib/agronomy/references";
import { languages } from "../src/lib/language";

test("Mayese One records the five rain-fed Meher windows in table 12", () => {
  const source = referenceCalendars.find(calendar => calendar.id === "mayese-one");
  assert.ok(source);
  assert.match(source.url, /amhpasidp\.gov\.et\/.+#page=25$/);
  assert.deepEqual(source.ranges, {
    Teff: ["07-10", "07-30"],
    Maize: ["07-10", "07-30"],
    Wheat: ["07-10", "07-30"],
    Sorghum: ["04-10", "04-30"],
    Barley: ["07-10", "07-30"],
  });
  for (const lang of languages) assert.match(source.note[lang], /2016.*034.*035/);
});

test("Aba’ala keeps the ministry's flood-based dates and leaves wheat unavailable", () => {
  const source = referenceCalendars.find(calendar => calendar.id === "abaala");
  assert.ok(source);
  assert.match(source.url, /moa\.gov\.et\/.+#page=51$/);
  assert.equal(Object.hasOwn(source.ranges, "Wheat"), false);
  assert.deepEqual(source.ranges, {
    Teff: ["07-10", "07-30"],
    Maize: ["05-10", "06-15"],
    Sorghum: ["04-01", "05-10"],
    Barley: ["07-10", "07-30"],
  });
});

test("both calendars identify their scope and limitations in all three languages", () => {
  assert.equal(referenceCalendars.length, 2);
  for (const { label, note } of referenceCalendars) {
    for (const copy of [label, note]) {
      assert.equal(new Set(languages.map(lang => copy[lang])).size, languages.length);
      for (const lang of languages) {
        assert.ok(copy[lang].trim());
        assert.equal(/\p{Script=Ethiopic}/u.test(copy[lang]), lang === "am");
      }
    }
  }
});
