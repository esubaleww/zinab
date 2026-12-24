import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { GET, POST as voice } from "../src/app/api/voice/route";
import { POST as tts } from "../src/app/api/tts/route";
import { recordingType } from "../src/lib/ai/speech";

function recording(language: string, type: string, size = 10) {
  const body = new FormData();
  body.append("language", language);
  body.append("audio", new Blob([new Uint8Array(size)], { type }), "sample");
  return new Request("http://localhost/api/voice", { method: "POST", body });
}

const answer = (language: string, text: string) =>
  new Request("http://localhost/api/tts", {
    method: "POST", body: JSON.stringify({ language, text }),
    headers: { "Content-Type": "application/json" },
  });

async function available(language: string) {
  const res = GET(new Request("http://localhost/api/voice?language=" + language));
  assert.equal(res.headers.get("cache-control"), "no-store");
  return (await res.json()).available;
}

test("preserves the browser container when preparing speech input", () => {
  assert.equal(recordingType("audio/webm;codecs=opus"), "audio/webm");
  assert.equal(recordingType("audio/ogg;codecs=opus"), "audio/ogg");
  assert.equal(recordingType("audio/mp4;codecs=mp4a.40.2"), "audio/m4a");
  assert.equal(recordingType("audio/wav"), "audio/wav");
  assert.equal(recordingType("application/octet-stream"), null);
});

test("rejects invalid or excessive recordings and speech input before provider calls", async () => {
  assert.equal((await voice(recording("am", "audio/webm", 0))).status, 400);
  assert.equal((await voice(recording("unknown", "audio/wav"))).status, 400);
  assert.equal((await voice(recording("en", "text/plain"))).status, 415);
  assert.equal((await voice(recording("en", "audio/webm", 3 * 1024 * 1024 + 1))).status, 413);
  assert.equal((await tts(answer("en", "  "))).status, 400);
  assert.equal((await tts(answer("om", "x".repeat(1001)))).status, 400);
  assert.equal((await tts(answer("unknown", "test"))).status, 400);
});

function resetVoiceKeys(t: TestContext) {
  const keys = ["GEMINI_API_KEY_1", "GEMINI_API_KEY_2", "ADDIS_API_KEY"];
  const saved = keys.map(key => process.env[key]);
  t.after(() => {
    keys.forEach((key, i) => {
      if (saved[i] === undefined) delete process.env[key];
      else process.env[key] = saved[i];
    });
  });
  keys.forEach(key => delete process.env[key]);
}

test("missing voice configuration fails clearly and never switches languages", async t => {
  resetVoiceKeys(t);
  assert.equal(await available("am"), false);
  assert.equal((await voice(recording("am", "audio/webm"))).status, 503);
  assert.equal((await tts(answer("en", "test"))).status, 503);
  process.env.GEMINI_API_KEY_2 = "example";
  assert.equal(await available("am"), true);
  assert.equal(await available("en"), true);
  assert.equal(await available("om"), false);
  assert.equal((await voice(recording("om", "audio/ogg"))).status, 503);
  assert.equal((await tts(answer("om", "test"))).status, 503);
  process.env.ADDIS_API_KEY = "example";
  assert.equal(await available("om"), true);
  assert.equal(await available("unknown"), false);
});

test("transcription uses the selected language and returns only the question after provider fallback", async t => {
  resetVoiceKeys(t);
  process.env.GEMINI_API_KEY_1 = "test-1";
  process.env.GEMINI_API_KEY_2 = "test-2";
  const requests: Request[] = [];
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init));
    if (requests.length === 1) return new Response(null, { status: 403 });
    return Response.json({
      id: "test", status: "completed", model: "gemini-transcribe-1",
      created: "2026-12-23T12:00:00Z", updated: "2026-12-23T12:00:00Z",
      steps: [{ type: "model_output", content: [{ type: "text", text: "  ነገ ዝናብ ይኖራል? " }] }],
    });
  });
  const res = await voice(recording("am", "audio/webm;codecs=opus"));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { question: "ነገ ዝናብ ይኖራል?" });
  assert.equal(requests.length, 2);
  const body = await requests[1].json();
  assert.equal(body.store, false);
  assert.equal(body.input[0].mime_type, "audio/webm");
  assert.deepEqual(body.generation_config.transcription_config.language_codes, ["am-ET"]);
});

test("Gemini playback sends the selected speech locale and returns the original WAV bytes", async t => {
  resetVoiceKeys(t);
  process.env.GEMINI_API_KEY_1 = "example";
  const requests: Request[] = [];
  const fixture = Buffer.from("RIFF0000WAVEfixture");
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init));
    return Response.json({
      steps: [{ type: "model_output", content: [{
        type: "audio", mime_type: "audio/wav", data: fixture.toString("base64"),
      }] }],
    });
  });

  for (const [language, locale, text] of [
    ["am", "am-ET", "ዛሬ 2 ሚ.ሜ ዝናብ ይጠበቃል።"],
    ["en", "en-US", "Today 2 mm of precipitation forecast."],
  ] as const) {
    const response = await tts(answer(language, text));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "audio/wav");
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), fixture);
    assert.equal(requests.length, 1);
    const body = await requests.pop()!.json();
    assert.equal(body.model, "gemini-3.8-flash-lite-tts");
    assert.equal(body.store, false);
    assert.equal(body.input[0].text, text);
    assert.deepEqual(body.generation_config.speech_config, [{ voice: "Kore", language: locale }]);
  }
});

test("Afaan Oromo recording and playback use Addis even when Gemini is configured", async t => {
  resetVoiceKeys(t);
  process.env.ADDIS_API_KEY = "example";
  process.env.GEMINI_API_KEY_1 = "example";
  const requests: Request[] = [];
  const question = "Boru roobni jiraa?";
  const text = "Boru roobni 2 mm ni eegama.";
  // The SDK expects a length-prefixed frame, a zero terminator and JSON metadata.
  const frame = Buffer.concat([Buffer.from([0, 0, 0, 3, 1, 2, 3, 0, 0, 0, 0]), Buffer.from('{"data":{}}')]);
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init));
    return requests.length === 1
      ? Response.json({ data: { transcription: question } })
      : new Response(frame, { headers: { "x-addis-audio-protocol": "mp3-frames-v1" } });
  });

  const transcript = await voice(recording("om", "audio/webm;codecs=opus"));
  assert.deepEqual(await transcript.json(), { question });
  const response = await tts(answer("om", text));
  assert.equal(response.headers.get("content-type"), "audio/mpeg");
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), new Uint8Array([1, 2, 3]));
  assert.equal(requests.length, 2);
  const form = await requests[0].formData();
  const metadata = form.get("request_data");
  assert.ok(metadata instanceof Blob);
  assert.equal(JSON.parse(await metadata.text()).language_code, "om");
  const playback = await requests[1].json();
  assert.equal(playback.language, "om");
  assert.equal(playback.voice_id, "om-bikila");
  assert.equal(playback.text, text);
});
