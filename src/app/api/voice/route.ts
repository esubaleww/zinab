import { z } from "zod";
import { hasSpeech, recordingType, transcribe } from "@/lib/ai/speech";
import { languages } from "@/lib/language";

const MAX_BYTES = 3 * 1024 * 1024;
const languageSchema = z.enum(languages);

// Check availability before asking for microphone access.
export function GET(request: Request) {
  const language = languageSchema.safeParse(new URL(request.url).searchParams.get("language"));
  return Response.json({ available: language.success && hasSpeech(language.data) }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 4096) {
    return Response.json({ error: "Recording too large" }, { status: 413 });
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  const language = languageSchema.safeParse(form?.get("language"));
  if (!language.success || !(file instanceof File) || !file.size) {
    return Response.json({ error: "Recording and language required" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "Recording too large" }, { status: 413 });
  }
  const mime = recordingType(file.type);
  if (!mime) return Response.json({ error: "Unsupported recording format" }, { status: 415 });
  if (!hasSpeech(language.data)) {
    return Response.json({ error: "Voice is not configured" }, { status: 503 });
  }

  try {
    const question = await transcribe(file, mime, language.data, request.signal);
    if (!question || question.length > 360) {
      return Response.json({ error: "Please repeat a short question" }, { status: 422 });
    }
    return Response.json({ question }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not transcribe recording" }, { status: 502 });
  }
}
