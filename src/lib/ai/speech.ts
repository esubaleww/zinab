import { GoogleGenAI } from "@google/genai";
import AddisAI from "addisai";
import type { Language } from "@/lib/language";

const MAX_CACHE_BYTES = 8 * 1024 * 1024;
const CACHE_MS = 10 * 60_000;
const clips = new Map<string, { audio: Blob; expires: number }>();
const geminiLocale = { am: "am-ET", en: "en-US" } as const;

function geminiKeys() {
  return [...new Set([process.env.GEMINI_API_KEY_1, process.env.GEMINI_API_KEY_2])]
    .filter((key): key is string => !!key?.trim());
}

// Gemini's speech models list Amharic and English but not Afaan Oromo.
export function hasSpeech(language: Language) {
  return language === "om" ? !!process.env.ADDIS_API_KEY?.trim() : !!geminiKeys().length;
}

async function withGemini<T>(
  signal: AbortSignal,
  run: (client: GoogleGenAI, signal: AbortSignal) => Promise<T>,
): Promise<T> {
  for (const apiKey of geminiKeys()) {
    signal.throwIfAborted();
    try {
      const client = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
      return await run(client, AbortSignal.any([signal, AbortSignal.timeout(15_000)]));
    } catch {
      // Try the remaining configured key without logging user audio, text or credentials.
    }
  }
  throw new Error("Speech unavailable");
}

function addis() {
  return new AddisAI({ apiKey: process.env.ADDIS_API_KEY, logLevel: "off", maxRetries: 0 });
}

export function recordingType(type: string) {
  const mime = type.split(";")[0].trim().toLowerCase();
  // Safari's audio-only MP4 recording uses the M4A container.
  if (mime === "audio/mp4" || mime === "audio/x-m4a") return "audio/m4a";
  return ["audio/webm", "audio/ogg", "audio/wav", "audio/m4a"].includes(mime)
    ? mime : null;
}

export async function transcribe(
  file: File, mime: string, language: Language, signal: AbortSignal,
) {
  if (language === "om") {
    const { text } = await addis().speech.transcribe(
      { audio: file, language },
      { signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) },
    );
    return text.trim();
  }

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  return withGemini(signal, async (client, signal) => {
    const result = await client.interactions.create({
      model: "gemini-transcribe-1",
      store: false,
      input: [{ type: "audio", mime_type: mime, data }],
      generation_config: {
        transcription_config: { language_codes: [geminiLocale[language]] },
      },
    }, { signal });
    return result.output_text?.trim() ?? "";
  });
}

async function synthesize(text: string, language: Language, signal: AbortSignal) {
  if (language === "om") {
    const stream = await addis().voice.stream(
      { text, language, voiceId: "om-bikila" },
      { signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]) },
    );
    const bytes = await stream.arrayBuffer();
    if (!bytes.byteLength) throw new Error("Empty audio");
    return new Blob([bytes], { type: "audio/mpeg" });
  }

  return withGemini(signal, async (client, signal) => {
    const result = await client.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      store: false,
      input: [{ type: "text", text }],
      response_format: { type: "audio", mime_type: "audio/wav" },
      generation_config: { speech_config: [{ voice: "Kore", language: geminiLocale[language] }] },
    }, { signal });
    const data = result.output_audio?.data;
    if (!data) throw new Error("Empty audio");
    // Non-streaming Gemini TTS returns a complete WAV file.
    const bytes = Buffer.from(data, "base64");
    if (bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WAVE") {
      throw new Error("Invalid audio");
    }
    return new Blob([bytes], { type: "audio/wav" });
  });
}

export async function spokenAnswer(text: string, language: Language, signal: AbortSignal) {
  const key = language + ":" + text;
  const hit = clips.get(key);
  if (hit && hit.expires > Date.now()) return hit.audio;

  const audio = await synthesize(text, language, signal);
  if (audio.size <= MAX_CACHE_BYTES) {
    const now = Date.now();
    let total = audio.size;
    for (const [id, clip] of clips) {
      if (clip.expires <= now || id === key) clips.delete(id);
      else total += clip.audio.size;
    }
    for (const [id, clip] of clips) {
      if (total <= MAX_CACHE_BYTES) break;
      clips.delete(id);
      total -= clip.audio.size;
    }
    clips.set(key, { audio, expires: now + CACHE_MS });
  }
  return audio;
}
