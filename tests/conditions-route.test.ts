import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/conditions/route";
import { ethiopiaDate } from "../src/lib/facts";

const town = { lat: 11.591, lon: 37.39 };

function request(body: object | string) {
  return POST(
    new Request("http://localhost/api/conditions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

test("rejects invalid locations and client-supplied facts before calling providers", async (t) => {
  const provider = t.mock.method(globalThis, "fetch", async () => Response.error());
  for (const input of [
    "{",
    {},
    { ...town, lat: "11.59" },
    { ...town, lon: 0 },
    { lat: town.lon, lon: town.lat },
    { ...town, weatherOnly: "true" },
    { ...town, facts: { rainTodayMm: 26 } },
  ]) {
    const response = await request(input);
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "invalid_location" });
  }
  assert.equal(provider.mock.callCount(), 0);
});

test("returns a private, coordinate-bound snapshot when optional soil data fails", async (t) => {
  const today = ethiopiaDate();
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const { hostname, searchParams } = new URL(url);
    if (hostname === "rest.isric.org") return new Response(null, { status: 503 });
    assert.equal(hostname, "api.open-meteo.com");
    assert.equal(searchParams.get("latitude"), String(town.lat));
    assert.equal(searchParams.get("longitude"), String(town.lon));
    return Response.json({
      daily: {
        time: [today],
        precipitation_sum: [1],
        temperature_2m_max: [26],
      },
    });
  });
  const response = await request(town);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  const { lat, lon, fetchedAt, facts } = await response.json();
  assert.deepEqual({ lat, lon }, town);
  assert.equal(ethiopiaDate(new Date(fetchedAt)), today);
  assert.equal(facts.daily[0].date, today);
  assert.equal(facts.rainTodayMm, 1);
  assert.equal(facts.soilSource, null);
  assert.equal(facts.todayTemp, 26);
  assert.equal(facts.soilPh, null);
  assert.equal(facts.todaySoilMoisturePct, null);
  assert.equal(facts.daily[1].rainMm, null);
});

test("weather-only requests keep moisture and skip soil providers and preset samples", async t => {
  const today = ethiopiaDate();
  const provider = t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(new URL(url).hostname, "api.open-meteo.com");
    return Response.json({
      daily: { time: [today], precipitation_sum: [0] },
      hourly: { time: [today + "T15:00"], soil_moisture_3_to_9cm: [0.246] },
    });
  });
  const response = await request({ lat: 11.59, lon: 37.39, weatherOnly: true });
  assert.equal(response.status, 200);
  assert.equal(provider.mock.callCount(), 1);
  const { facts } = await response.json();
  assert.equal(facts.todaySoilMoisturePct, 24.6);
  assert.equal(facts.soilSource, null);
  assert.deepEqual([facts.soilPh, facts.soilClayPct, facts.soilSandPct], [null, null, null]);
});

test("a failed or stale forecast returns a plain 503 without partial facts", async (t) => {
  const provider = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Provider details should stay private");
  });
  const unavailable = async () => {
    const response = await request(town);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "forecast_unavailable" });
  };
  await unavailable();
  provider.mock.mockImplementation(async () =>
    Response.json({
      daily: { time: ["2001-01-01"], precipitation_sum: [42] },
    }),
  );
  await unavailable();
});
