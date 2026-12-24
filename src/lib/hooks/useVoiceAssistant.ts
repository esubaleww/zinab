import { useEffect, useRef, useState } from "react";
import { translator, type Language } from "@/lib/language";

function release(stream: MediaStream) {
  stream.getTracks().forEach(track => track.stop());
}

export function useVoiceAssistant(onQuestion: (text: string) => void, language: Language) {
  const t = translator(language);
  const [isRecording, setRecording] = useState(false);
  const [isProcessing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  function stopRecording() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function startRecording() {
    if (active.current) return;
    const job = new AbortController();
    active.current = job;
    setError(null);
    setProcessing(true);

    const unavailable = t(
      "Voice is not configured for this language. Please type your question.",
      "ለዚህ ቋንቋ የድምፅ አገልግሎት አልተዘጋጀም። ጥያቄዎን ይጻፉ።",
      "Tajaajilli sagalee afaan kanaaf hin qophoofne. Gaaffii kee barreessi.",
    );
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    let gettingMic = false;
    try {
      const status = await fetch("/api/voice?language=" + language, {
        signal: AbortSignal.any([job.signal, AbortSignal.timeout(6000)]),
      });
      if (!status.ok) throw new Error();
      if (!(await status.json()).available) {
        setError(unavailable);
        return;
      }

      gettingMic = true;
      job.signal.throwIfAborted();
      if (typeof MediaRecorder === "undefined") throw new Error();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      job.signal.throwIfAborted();
      const device = new MediaRecorder(stream);
      recorder.current = device;
      const chunks: Blob[] = [];
      await new Promise<void>((resolve, reject) => {
        device.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        device.onerror = () => reject(new Error("Recording interrupted"));
        device.onstop = () => resolve();
        job.signal.addEventListener("abort", () => {
          if (device.state === "recording") device.stop();
          reject(job.signal.reason);
        }, { once: true });
        device.start();
        timer = window.setTimeout(stopRecording, 30_000);
        setProcessing(false);
        setRecording(true);
      });
      clearTimeout(timer);
      release(stream);
      stream = undefined;
      gettingMic = false;
      job.signal.throwIfAborted();
      setRecording(false);
      setProcessing(true);

      // Keep the browser's actual codec and container. A label cannot convert WebM to WAV.
      const type = chunks[0]?.type || device.mimeType;
      const ext = type.split(";")[0].split("/")[1];
      const form = new FormData();
      form.append("audio", new Blob(chunks, { type }), "question." + (ext === "mp4" ? "m4a" : ext));
      form.append("language", language);
      const result = await fetch("/api/voice", {
        method: "POST", body: form,
        signal: AbortSignal.any([job.signal, AbortSignal.timeout(35_000)]),
      });
      if (result.status === 503) {
        setError(unavailable);
        return;
      }
      if (!result.ok) throw new Error();
      const { question } = await result.json();
      if (!job.signal.aborted && question) onQuestion(question);
    } catch {
      if (job.signal.aborted) return;
      setError(gettingMic ? t(
        "Check microphone access or type your question.",
        "የማይክሮፎን ፈቃድ ያረጋግጡ ወይም ጥያቄዎን ይጻፉ።",
        "Hayyama maayikiroofonii ilaali ykn gaaffii kee barreessi.",
      ) : t(
        "Couldn’t transcribe that. Try a short question or type it.",
        "ድምፁን መጻፍ አልተቻለም። አጭር ጥያቄ ይጠይቁ ወይም ይጻፉ።",
        "Sagaleen hin barreeffamne. Gaaffii gabaabaa gaafadhu ykn barreessi.",
      ));
    } finally {
      clearTimeout(timer);
      if (stream) release(stream);
      active.current = null;
      recorder.current = null;
      if (!job.signal.aborted) {
        setRecording(false);
        setProcessing(false);
      }
    }
  }

  return { isRecording, isProcessing, startRecording, stopRecording, error };
}
