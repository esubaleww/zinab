import { useEffect, useRef, useState } from "react";
import { translator, type Language } from "@/lib/language";

export const RECORDING_LIMIT_SECONDS = 30;
type Phase = "idle" | "preparing" | "recording" | "transcribing";
type Job = { controller: AbortController; recorder?: MediaRecorder };

function stopDevice(device?: MediaRecorder) {
  if (device?.state === "recording") device.stop();
}

function recordingError(status: number, language: Language) {
  const t = translator(language);
  switch (status) {
    case 400:
    case 422:
      return t("I couldn’t hear a clear question. Try again or type it.",
        "ጥያቄዎ በግልጽ አልተሰማም። ይድገሙ ወይም ይጻፉ።",
        "Gaaffiin kee ifatti hin dhaga’amne. Irra deebi’i ykn barreessi.");
    case 413:
      return t("Recording too large. Try a shorter question.",
        "የድምፅ ፋይሉ በጣም ትልቅ ነው። አጭር ጥያቄ ይሞክሩ።",
        "Faayilli sagalee guddaadha. Gaaffii gabaabaa yaali.");
    case 415:
      return t("This recording format isn’t supported. Type your question.",
        "ይህ የድምፅ ፋይል ዓይነት አይደገፍም። ጥያቄዎን ይጻፉ።",
        "Gosti faayila sagalee kanaa hin deeggaramu. Gaaffii kee barreessi.");
    case 503:
      return t("Voice is unavailable in this language. Type your question.",
        "ለዚህ ቋንቋ የድምፅ አገልግሎት የለም። ጥያቄዎን ይጻፉ።",
        "Tajaajilli sagalee afaan kanaaf hin jiru. Gaaffii kee barreessi.");
    default:
      return t("Couldn’t transcribe that. Try again or type your question.",
        "ድምፁን መጻፍ አልተቻለም። ይድገሙ ወይም ጥያቄዎን ይጻፉ።",
        "Sagaleen hin barreeffamne. Irra deebi’i ykn gaaffii kee barreessi.");
  }
}

export function useVoiceAssistant(onQuestion: (text: string) => void, language: Language) {
  const t = translator(language);
  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const active = useRef<Job | null>(null);

  useEffect(() => () => active.current?.controller.abort(), []);

  function clearError() {
    setError(null);
  }

  function cancel() {
    active.current?.controller.abort();
    active.current = null;
    setPhase("idle");
    setElapsed(0);
    clearError();
  }

  function stopRecording() {
    stopDevice(active.current?.recorder);
  }

  async function record(job: Job) {
    const { signal } = job.controller;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    let tick: number | undefined;
    let limit: number | undefined;
    try {
      // A dismissed request for permission may resolve after a new recording starts.
      signal.throwIfAborted();
      const device = new MediaRecorder(stream);
      job.recorder = device;
      const chunks: Blob[] = [];
      await new Promise<void>((resolve, reject) => {
        device.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        device.onerror = () => reject(new Error("Recording interrupted"));
        device.onstop = () => resolve();
        signal.addEventListener("abort", () => {
          reject(signal.reason);
          stopDevice(device);
        }, { once: true });
        device.start();
        const started = performance.now();
        setPhase("recording");
        tick = window.setInterval(() => {
          const seconds = Math.floor((performance.now() - started) / 1000);
          setElapsed(Math.min(seconds, RECORDING_LIMIT_SECONDS));
        }, 1000);
        limit = window.setTimeout(() => stopDevice(device), RECORDING_LIMIT_SECONDS * 1000);
      });
      signal.throwIfAborted();
      return new Blob(chunks, { type: chunks[0]?.type || device.mimeType });
    } finally {
      clearInterval(tick);
      clearTimeout(limit);
      stream.getTracks().forEach(track => track.stop());
      job.recorder = undefined;
    }
  }

  async function startRecording() {
    if (active.current) return;
    const job: Job = { controller: new AbortController() };
    const { signal } = job.controller;
    active.current = job;
    clearError();
    setPhase("preparing");
    let failure = t("Couldn’t check voice availability. Try again or type your question.",
      "የድምፅ አገልግሎቱን ማረጋገጥ አልተቻለም። ይድገሙ ወይም ጥያቄዎን ይጻፉ።",
      "Tajaajila sagalee mirkaneessuun hin danda’amne. Irra deebi’i ykn gaaffii kee barreessi.");
    try {
      const status = await fetch("/api/voice?language=" + language, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      });
      if (!status.ok) throw new Error();
      const { available } = await status.json();
      signal.throwIfAborted();
      if (!available) return setError(recordingError(503, language));

      failure = t("Check microphone access or type your question.",
        "የማይክሮፎን ፈቃድ ያረጋግጡ ወይም ጥያቄዎን ይጻፉ።",
        "Hayyama maayikiroofonii ilaali ykn gaaffii kee barreessi.");
      if (typeof MediaRecorder === "undefined") throw new Error();
      const clip = await record(job);
      signal.throwIfAborted();
      if (!clip.size) return setError(recordingError(422, language));
      setPhase("transcribing");
      failure = recordingError(502, language);

      // Keep the browser's actual codec and container. A label cannot convert WebM to WAV.
      const ext = clip.type.split(";")[0].split("/")[1];
      const form = new FormData();
      form.append("audio", clip, "question." + (ext === "mp4" ? "m4a" : ext));
      form.append("language", language);
      const result = await fetch("/api/voice", {
        method: "POST", body: form,
        signal: AbortSignal.any([signal, AbortSignal.timeout(35_000)]),
      });
      signal.throwIfAborted();
      if (!result.ok) return setError(recordingError(result.status, language));
      const { question } = await result.json();
      signal.throwIfAborted();
      if (typeof question !== "string" || !question.trim()) return setError(recordingError(422, language));
      onQuestion(question.trim());
    } catch {
      if (!signal.aborted) setError(failure);
    } finally {
      if (active.current === job && !signal.aborted) {
        active.current = null;
        setElapsed(0);
        setPhase("idle");
      }
    }
  }

  return { phase, elapsed, error, clearError, startRecording, stopRecording, cancel };
}
