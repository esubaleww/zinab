import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { POST } from "../src/app/api/soil/route";

const bahirDar = { lat: 11.59, lon: 37.39 };
const field = { ...bahirDar, lat: 11.59001 };
const fallback = { ...bahirDar, source: "isdasoil", ph: 7, clayPct: 31, sandPct: 35 };

// Start each test past the previous test's cache lifetime and rate limit.
let now = Date.now();
function mockProvider(t: TestContext, respond: () => Promise<Response>) {
  now += 86_400_001;
  t.mock.method(Date, "now", () => now);
  return t.mock.method(globalThis, "fetch", respond);
}

async function request(body: object | string, status = 200) {
  const response = await POST(new Request("http://localhost/api/soil", {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
  }));
  assert.equal(response.status, status);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  if (status === 429) assert.equal(response.headers.get("Retry-After"), "60");
  return response.json();
}

function layer(name: string, mean: number | null, factor = 10) {
  return { name, unit_measure: { d_factor: factor }, depths: [{ label: "0-5cm", values: { mean } }] };
}

test("soil requests reject malformed, out-of-area and client-supplied readings before fetch", async t => {
  const provider = mockProvider(t, async () => Response.error());
  for (const input of ["{", {}, { ...field, lat: "11" }, { ...field, lon: 0 }, { ...field, ph: 7 }]) {
    assert.deepEqual(await request(input, 400), { error: "invalid_location" });
  }
  assert.equal(provider.mock.callCount(), 0);
});

test("masked SoilGrids pixels use the Bahir Dar sample only at the exact preset", async t => {
  const layers = [layer("phh2o", null), layer("clay", null), layer("sand", null), layer("soc", 23)];
  mockProvider(t, async () => Response.json({ properties: { layers } }));
  assert.deepEqual(await request(bahirDar), fallback);
  assert.deepEqual(await request(field), {
    ...field, source: "soilgrids", ph: null, clayPct: null, sandPct: null,
  });
});

test("partial SoilGrids profiles retain zero, isolate wrong scales and retry without mixing depths", async t => {
  const layers = [layer("phh2o", 61), layer("clay", 0), layer("sand", 410, 100)];
  const provider = mockProvider(t, async () => Response.json({ properties: { layers } }));
  const partial = { ...bahirDar, source: "soilgrids", ph: 6.1, clayPct: 0, sandPct: null };
  assert.deepEqual(await request(bahirDar), partial);
  layers[2] = layer("sand", 410);
  assert.deepEqual(await request(bahirDar), { ...partial, sandPct: 41 });
  assert.equal(provider.mock.callCount(), 2);
});

test("outages stay private and repeated field requests receive a retry interval", async t => {
  const provider = mockProvider(t, async () => { throw new Error("private upstream details"); });
  assert.deepEqual(await request(bahirDar), fallback);
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(await request(field, 503), { error: "soil_unavailable" });
  }
  assert.deepEqual(await request(field, 429), { error: "soil_busy" });
  assert.equal(provider.mock.callCount(), 5);
});
