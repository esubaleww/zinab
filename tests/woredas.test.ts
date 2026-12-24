import test from "node:test";
import assert from "node:assert/strict";
import { districtAt } from "../src/lib/woredas";

test("nearby locations on either side of the Bahir Dar town enclave stay distinct", async () => {
  // The town is cut out of the surrounding district's polygon as a hole.
  // Rounding the lookup or cache key to two decimals would merge these points.
  const [town, rural] = await Promise.all([
    districtAt(11.5766, 37.3007), districtAt(11.5764, 37.3007),
  ]);
  assert.deepEqual(town, { woreda: "Bahir Dar town", zone: "Bahir Dar town Admin", region: "Amhara" });
  assert.deepEqual(rural, { woreda: "Bahir Dar Zuria", zone: "North Gojam", region: "Amhara" });
});

test("the two disconnected parts of Welmera resolve to the same district", async () => {
  const welmera = { woreda: "Welmera", zone: "West Shewa", region: "Oromia" };
  assert.deepEqual(await districtAt(8.95, 38.48), welmera);
  assert.deepEqual(await districtAt(9.17, 38.51), welmera);
});

test("capital locations retain their sub-city labels", async () => {
  assert.deepEqual(await districtAt(8.98, 38.8), {
    woreda: "Bole Sub City", zone: "Region 14", region: "Addis Ababa",
  });
  assert.equal((await districtAt(9.03, 38.8))?.woreda, "Yeka Sub City");
});

test("edges, gaps in the service rectangle and invalid coordinates have no guessed district", async () => {
  // First vertex of the Bahir Dar Zuria inner ring in the pinned HDX edition.
  assert.equal(await districtAt(11.576489, 37.300654), null);
  assert.equal(await districtAt(3.5, 40), null);
  assert.equal(await districtAt(37.39, 11.59), null);
  assert.equal(await districtAt(NaN, 37.39), null);
  assert.equal(await districtAt(11.59, Infinity), null);
});
