import { z } from "zod";
import { hasSpeech, spokenAnswer } from "@/lib/ai/speech";
import { languages } from "@/lib/language";

const input = z.object({
  text: z.string().trim().min(1).max(1000),
  language: z.enum(languages),
});

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > 8192) {
    return Response.json({ error: "Request too large" }, { status: 413 });
  }
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Short answer and language required" }, { status: 400 });
  }
  const { text, language } = parsed.data;
  if (!hasSpeech(language)) {
    return Response.json({ error: "Voice is not configured" }, { status: 503 });
  }
  try {
    const clip = await spokenAnswer(text, language, request.signal);
    return new Response(clip, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Playback unavailable" }, { status: 502 });
  }
}
