import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../src/app/api/search/route";
import { parseSearchResults } from "../src/lib/geocode";
import { inServiceArea, parseSavedPlaces, placeLabel, pointPlace } from "../src/lib/places";
import { POST as lookup } from "../src/app/api/district/route";

const city = { name: "Bahir Dar", lat: 11.59, lon: 37.39 };
const result = {
  name: city.name, display_name: "Bahir Dar, Amhara, Ethiopia",
  address: { country_code: "et" }, lat: "11.59", lon: "37.39",
};

test("GPS and map selection keep the exact coordinates used for weather", () => {
  assert.deepEqual(pointPlace(11.591017, 37.393286), {
    field: true, name: "11.59102° N, 37.39329° E", lat: 11.591017, lon: 37.393286,
  });
  assert.equal(pointPlace(2.99999, 37.39), null);
  assert.equal(pointPlace(37.39, 11.59), null);
  assert.equal(inServiceArea(11.59, NaN), false);
});

test("woreda labels preserve nearby field coordinates and handle older bookmarks", async () => {
  const [legacy] = parseSavedPlaces(JSON.stringify([{ name: "11.5300° N, 37.4100° E", lat: 11.53, lon: 37.41 }]));
  assert.equal(legacy.field, true);
  const response = await lookup(new Request("http://localhost/api/district", {
    method: "POST", body: JSON.stringify({ lat: legacy.lat, lon: legacy.lon }),
  }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  const { district } = await response.json();
  const label = placeLabel(legacy, district, "am");
  assert.equal(label.name, "Bahir Dar Zuria");
  assert.match(label.detail, /ወረዳ.*North Gojam.*Amhara/);
  assert.equal(placeLabel(legacy, null, "om").name, "Lafa filatame");
  assert.equal(placeLabel(legacy, undefined, "en").name, "Selected field");
  const village = { ...city, displayName: result.display_name };
  assert.deepEqual(parseSavedPlaces(JSON.stringify([village])), [village]);
  assert.equal(placeLabel(village, district, "en").name, city.name);
});

test("invalid points cannot trigger a lookup or supply an administrative name", async () => {
  for (const body of [{lat: 11.59, lon: 37.39, name: "Override"}, {lat: 0, lon: 37.39}, {lat:"11", lon:37}]) {
    assert.equal((await lookup(new Request("http://localhost/api/district", {method:"POST", body:JSON.stringify(body)}))).status,400);
  }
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
    assert.equal(url.searchParams.has("featureType"), false);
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
