import test from "node:test";
import assert from "node:assert/strict";
import { compareWindow, emptyWindow, windowIssue } from "../src/lib/agronomy/window";

const daily = [
  { date: "2026-12-30", rainMm: null },
  { date: "2026-12-31", rainMm: 0.04 },
  { date: "2027-01-01", rainMm: 0 },
  { date: "2027-01-02", rainMm: 2.3 },
].map(row => ({ ...row, rainProb: null, tMax: null, tMin: null }));

test("a window needs two real, ordered Gregorian dates, including the year", () => {
  assert.equal(windowIssue(emptyWindow), "empty");
  assert.equal(windowIssue({ start: "2028-02-29", end: "" }), "incomplete");
  for (const start of ["2026-02-29", "2026-04-31", "2026-1-2", "0000-12-25", "2026-01-03T00:00:00Z"]) {
    const dates = { start, end: "2028-02-29" };
    assert.equal(windowIssue(dates), "invalid");
    assert.equal(compareWindow(dates, daily), null);
  }
  assert.equal(windowIssue({ start: "2028-02-29", end: "2028-02-28" }), "reversed");
  assert.equal(windowIssue({ start: "2028-02-29", end: "2028-02-29" }), null);
});

test("clip to the actual forecast at both ends, including New Year and trace rain", () => {
  const start = "2026-12-31";
  assert.deepEqual(compareWindow({ start, end: "2027-01-20" }, daily), {
    status: "before", overlap: { start, end: "2027-01-02", days: 3, rainMm: 2.34 },
  });
  assert.deepEqual(compareWindow({ start: "2026-10-01", end: "2026-12-30" }, daily), {
    status: "inside", overlap: { start: "2026-12-30", end: "2026-12-30", days: 1, rainMm: null },
  });
  assert.equal(compareWindow({start, end: start}, daily)?.overlap?.rainMm, 0.04);
  assert.equal(compareWindow({start: "2027-01-01", end: "2027-01-01"}, daily)?.overlap?.rainMm, 0);
});

test("past, future and unavailable forecasts never report a zero total", () => {
  const past = { start: "2026-12-12", end: "2026-12-29" };
  const future = { start: "2027-01-03", end: "2027-01-18" };
  assert.deepEqual(compareWindow(past, daily), { status: "after", overlap: null });
  assert.deepEqual(compareWindow(future, daily), { status: "before", overlap: null });
  assert.equal(compareWindow(future, []), null);
});

test("a missing, duplicated or invalid observation inside the overlap invalidates its total", () => {
  const dates = { start: "2026-12-31", end: "2027-01-02" };
  const [, a, b, c] = daily;
  for (const rows of [[a,c], [a,a,c], [a,b,b,c],
    ...[null, NaN, -0.1, Infinity].map(rainMm => [a,{...b,rainMm},c])]) {
    assert.equal(compareWindow(dates, rows)?.overlap?.rainMm, null);
  }
});
