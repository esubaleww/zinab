import { useEffect, useRef, useState } from "react";
import { translator, type Language } from "@/lib/language";

export function useSpeakText() {
  const [phase, setPhase] = useState<"idle" | "loading" | "playing">("idle");
  const [error, setError] = useState<string | null>(null);
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  function stop() {
    active.current?.abort();
    active.current = null;
    setPhase("idle");
    setError(null);
  }

  async function speak(text: string, language: Language) {
    if (!text.trim()) return;
    stop();
    const job = new AbortController();
    active.current = job;
    setPhase("loading");
    const t = translator(language);
    const synth = window.speechSynthesis;
    // Ask the device to load its voice list while the server prepares the clip.
    synth?.getVoices();

    function finish(message: string | null = null) {
      if (job.signal.aborted) return;
      active.current = null;
      setPhase("idle");
      setError(message);
    }

    function playing() {
      if (!job.signal.aborted) setPhase("playing");
    }

    let configured = true;
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language }),
        signal: AbortSignal.any([job.signal, AbortSignal.timeout(35_000)]),
      });
      configured = response.status !== 503;
      if (!response.ok) throw new Error();
      const clip = await response.blob();
      if (job.signal.aborted) return;
      const url = URL.createObjectURL(clip);
      const audio = new Audio(url);
      await new Promise<void>((resolve, reject) => {
        audio.onplaying = playing;
        audio.onended = () => resolve();
        audio.onerror = () => reject(new Error("Cannot play audio"));
        job.signal.addEventListener("abort", () => {
          audio.pause();
          resolve();
        }, { once: true });
        audio.play().catch(reject);
      }).finally(() => URL.revokeObjectURL(url));
      finish();
    } catch {
      if (job.signal.aborted) return;
      const failed = t(
        "Playback unavailable. Please read the answer.",
        "ድምፅ አይገኝም። እባክዎ መልሱን ያንብቡ።",
        "Sagaleen hin jiru. Maaloo deebii dubbisi.",
      );
      const voice = synth?.getVoices().find(v =>
        v.lang.toLowerCase().split(/[-_]/)[0] === language,
      );
      if (!voice || typeof SpeechSynthesisUtterance === "undefined") {
        finish(configured ? failed : t(
          "No voice configured for this language. Please read the answer.",
          "ለዚህ ቋንቋ ድምፅ አልተዘጋጀም። እባክዎ መልሱን ያንብቡ።",
          "Sagaleen afaan kanaaf hin qophoofne. Maaloo deebii dubbisi.",
        ));
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.onstart = playing;
      utterance.onend = () => finish();
      utterance.onerror = () => finish(failed);
      job.signal.addEventListener("abort", () => synth.cancel(), { once: true });
      synth.speak(utterance);
    }
  }

  return { speak, stop, phase, error };
}
