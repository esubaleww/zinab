import test from "node:test";
import assert from "node:assert/strict";
import { ethiopianClock, ethiopianDay, spokenClock } from "../src/lib/ethiopianTime";
import { ethiopiaDate } from "../src/lib/facts";
import { languages } from "../src/lib/language";

test("the same forecast day has a full Ethiopian date in each language", () => {
  assert.equal(ethiopianDay("2026-12-24", "en"), "Thursday, Tahsas 15, 2019 E.C.");
  assert.equal(ethiopianDay("2026-12-24", "am"), "ሐሙስ፣ ታኅሣሥ 15 ቀን 2019 ዓ.ም.");
  assert.equal(ethiopianDay("2026-12-24", "om"), "Kamisa, Mudde 15, 2019 A.L.I.");
  assert.match(ethiopianDay("2026-10-11", "om"), /Onkoloolessa 1,/);
  assert.match(ethiopianDay("2027-02-08", "om"), /Guraandhala 1,/);
  assert.match(ethiopianDay("2027-06-08", "om"), /Waxabajjii 1,/);
});

test("the thirteenth month ends on day five or six before Meskerem", () => {
  assert.equal(ethiopianDay("2026-09-10", "en"), "Thursday, Pagume 5, 2018 E.C.");
  assert.equal(ethiopianDay("2026-09-11", "en"), "Friday, Meskerem 1, 2019 E.C.");
  assert.equal(ethiopianDay("2027-09-11", "om"), "Sanbata, Qaammee 6, 2019 A.L.I.");
  assert.equal(ethiopianDay("2027-09-12", "am"), "እሑድ፣ መስከረም 1 ቀን 2020 ዓ.ም.");
});

test("the forecast date rolls at civil midnight in Ethiopia, independently of the clock cycles", () => {
  const before = "2026-09-10T20:59:59Z";
  const after = "2026-09-10T21:00:00Z";
  assert.match(ethiopianDay(ethiopiaDate(new Date(before)), "en"), /Pagume 5/);
  assert.match(ethiopianDay(ethiopiaDate(new Date(after)), "en"), /Meskerem 1/);
  assert.equal(ethiopianClock(before, "en"), "5:59 at night");
  assert.equal(ethiopianClock(after, "en"), "6:00 at midnight");
  assert.equal(spokenClock(after, "om"), "halkan walakkaa sa’aatii ja’a");
  assert.equal(spokenClock("2026-09-11T09:00:00Z", "am"), "እኩለ ቀን ስድስት ሰዓት");
});

test("the clock resets at 06:00 and 18:00 EAT and names the daypart", () => {
  const morning = "2026-12-24T04:05:00.000Z";
  const evening = "2026-12-24T19:05:00+03:00";
  assert.equal(ethiopianClock("2026-12-24T03:00:00Z", "en"), "12:00 in the morning");
  assert.equal(ethiopianClock("2026-12-24T15:00:00Z", "en"), "12:00 in the evening");
  assert.equal(ethiopianClock(morning, "en"), "1:05 in the morning");
  assert.equal(ethiopianClock(evening, "en"), "1:05 in the evening");
  assert.equal(ethiopianClock(morning, "am"), "ጠዋት 1:05");
  assert.equal(ethiopianClock(evening, "om"), "Galgala 1:05");
  assert.equal(spokenClock(morning, "en"), "five minutes past one in the morning");
  assert.equal(spokenClock(evening, "am"), "ምሽት አንድ ሰዓት ከአምስት ደቂቃ");
  assert.equal(spokenClock(morning, "om"), "ganama sa’aatii tokkoo fi daqiiqaa shan");
});

test("spoken clocks cover all hours and minutes with localized words only", () => {
  for (let minute = 0; minute < 24 * 60; minute++) {
    const instant = new Date(Date.UTC(2026, 11, 24, 0, minute)).toISOString();
    for (const language of languages) {
      const spoken = spokenClock(instant, language);
      assert.doesNotMatch(spoken, /[\d:]|undefined|NaN/);
      if (language === "am") assert.match(spoken, /ሰዓት/);
      if (language === "om") assert.match(spoken, /sa’aatii/);
    }
  }
  assert.equal(spokenClock("2026-12-24T11:01:00Z", "en"), "one minute past eight in the afternoon");
  assert.match(spokenClock("2026-12-24T11:59:00Z", "om"), /shantamii sagal/);
});

test("impossible dates and timestamp strings without a zone have localized fallbacks", () => {
  assert.equal(ethiopianDay("2026-02-29", "am"), "ቀን አልተገኘም");
  assert.equal(ethiopianClock("2026-09-11T10:00:00", "om"), "Sa’aatiin hin argamne");
  assert.equal(spokenClock("bad timestamp", "en"), "Time unavailable");
});
