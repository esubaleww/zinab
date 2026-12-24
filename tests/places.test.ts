import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../src/app/api/search/route";
import { parseSearchResults } from "../src/lib/geocode";
import { inServiceArea, parseSavedPlaces, pointPlace } from "../src/lib/places";

const city = { name: "Bahir Dar", lat: 11.59, lon: 37.39 };
const result = {
  name: city.name, display_name: "Bahir Dar, Amhara, Ethiopia",
  address: { country_code: "et" }, lat: "11.59", lon: "37.39",
};

test("GPS and map coordinates are labeled consistently and checked before rounding", () => {
  assert.deepEqual(pointPlace(11.591017, 37.393286), {
    name: "11.5910° N, 37.3933° E", lat: 11.591, lon: 37.3933,
  });
  assert.equal(pointPlace(2.99999, 37.39), null);
  assert.equal(pointPlace(37.39, 11.59), null);
  assert.equal(inServiceArea(11.59, NaN), false);
});

test("stored places tolerate broken JSON and ignore invalid or duplicate coordinates", () => {
  assert.deepEqual(parseSavedPlaces(null), []);
  assert.deepEqual(parseSavedPlaces("{"), []);
  assert.deepEqual(parseSavedPlaces(JSON.stringify([
    null, {}, { ...city, lon: "37" }, { ...city, name: "" }, city, { ...city, name: "Duplicate" },
  ])), [city]);
});

test("place names stay paired with valid Ethiopian results only", () => {
  assert.deepEqual(parseSearchResults([
    { ...result, lat: "11.59junk" }, result, { ...result, address: { country_code: "ke" } },
  ]), [{ ...city, displayName: result.display_name }]);
  assert.throws(() => parseSearchResults({ error: "upstream unavailable" }));
  assert.deepEqual(parseSearchResults([]), []);
});

test("malformed and repeated searches do not reach the provider twice", async (t) => {
  let now = Date.UTC(2026, 11, 24);
  t.mock.method(Date, "now", () => now);
  const mock = t.mock.method(globalThis, "fetch", async (url: URL) => {
    assert.equal(url.searchParams.get("countrycodes"), "et");
    assert.equal(url.searchParams.get("accept-language"), "am");
    assert.equal(url.searchParams.get("q"), "Bahir Dar");
    return Response.json([result]);
  });
  const search = (params: string) => GET(new Request(`https://test.invalid/api/search?${params}`));
  assert.equal((await search("q=x")).status, 400);
  assert.equal((await search("q=valid&lang=invalid")).status, 400);
  const first = await search("q=Bahir+++Dar&lang=am");
  assert.equal(first.status, 200);
  const cached = await search("q=bahir+dar&lang=am");
  assert.deepEqual(await first.json(), await cached.json());
  assert.equal((await search("q=Addis")).status, 429);
  assert.equal(mock.mock.callCount(), 1);
  now += 86_400_000;
  mock.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal((await search("q=Bahir+Dar&lang=am")).status, 502);
  assert.equal(mock.mock.callCount(), 2);
});
