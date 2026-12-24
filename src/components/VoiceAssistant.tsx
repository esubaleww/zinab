"use client";

import { useEffect, useRef, useState } from "react";
import { useVoiceAssistant } from "@/lib/hooks/useVoiceAssistant";
import { useSpeakText } from "@/lib/hooks/useSpeakText";
import { answerFor } from "@/lib/ai/answer";
import { interpret } from "@/lib/ai/intent";
import { Icon } from "./Icon";
import type { ComputedFacts } from "@/lib/facts";
import { cropNames, crops, translator, type Language, type Crop } from "@/lib/language";

interface Props {
  language: Language;
  facts?: ComputedFacts;
  crop: Crop;
  onCrop: (value: Crop) => void;
}

export default function VoiceAssistant({ language, facts, crop, onCrop }: Props) {
  const t = translator(language);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [waiting, setWaiting] = useState(false);
  const request = useRef<AbortController | null>(null);
  const { speak, stop, isSpeaking, error: listenError } = useSpeakText();
  const voice = useVoiceAssistant(text => void ask(text, true), language);
  const busy = waiting || voice.isProcessing || voice.isRecording;
  const ready = !!facts && !busy;
  const questions = [
    t("Rain tomorrow?", "ነገ ዝናብ ይኖራል?", "Boru roobni jiraa?"),
    t("Should I plant?", "ልዝራ?", "Nan facaasa?"),
    t("Soil moisture?", "የአፈር እርጥበት?", "Jiidhina biyyee?"),
  ];

  useEffect(() => () => request.current?.abort(), []);

  async function ask(raw: string, aloud = false) {
    const text = raw.trim();
    if (!text || !facts) return;
    stop();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setQuestion(text);
    setAnswer("");
    const dates = facts.daily.map(d => d.date);
    let intent = interpret(text, dates);
    if (intent.topic === "unknown" && intent.period !== "unsupported") {
      setWaiting(true);
      try {
        const res = await fetch("/api/text-ask", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]),
        });
        if (res.ok) intent = interpret(text, dates, (await res.json()).topic);
      } catch {
        // The localized unknown-topic answer is still available offline.
      }
    }
    if (controller.signal.aborted) return;
    setWaiting(false);
    const response = answerFor(intent, facts, crop, language);
    setAnswer(response);
    if (aloud) speak(response, language);
  }

  return (
    <section className="assistant" id="ask" aria-labelledby="ask-title">
      <div className="row">
        <h2 id="ask-title">{t("Ask Zinab", "ዝናብን ይጠይቁ", "Zinab gaafadhu")}</h2>
        <label className="pill crop">
          <Icon name="leaf" size={18}/>
          <select value={crop} aria-label={t("Crop", "ሰብል", "Midhaan")}
            onChange={e => onCrop(e.target.value as Crop)}>
            {crops.map(value => <option key={value} value={value}>{cropNames[value][language]}</option>)}
          </select>
        </label>
      </div>
      <p className="muted">{t("Ask about rain, soil or planting in your field.",
        "ስለ ዝናብ፣ አፈር ወይም ዘር ይጠይቁ።", "Waa’ee roobaa, biyyee ykn facaasa gaafadhaa.")}</p>
      <button type="button" className="mic-button" disabled={!facts || voice.isProcessing || waiting}
        aria-pressed={voice.isRecording}
        onClick={() => {
          if (voice.isRecording) voice.stopRecording();
          else { stop(); setQuestion(""); setAnswer(""); void voice.startRecording(); }
        }}>
        <span className="mic-icon"><Icon name={voice.isRecording ? "stop" : "mic"} size={22}/></span>
        {voice.isRecording ? t("Tap to finish", "ለመጨረስ ይንኩ", "Xumuruuf tuqi") :
         voice.isProcessing ? t("Transcribing…", "በመጻፍ ላይ…", "Barreessaa jira…") :
         t("Tap to speak", "ለመናገር ይንኩ", "Dubbachuuf tuqi")}
        <span className="wave" aria-hidden="true">{[7,15,23,11,30,19,10,22,14,6].map((v,i) =>
          <i key={i} style={{height:v, animationDelay: `${i * .07}s`}}/>)}</span>
      </button>
      <form className="ask-input" onSubmit={e => {e.preventDefault(); void ask(question);}}>
        <input aria-label={t("Your question", "ጥያቄዎ", "Gaaffii kee")} value={question} maxLength={360}
          placeholder={t("Or type a question…", "ወይም ጥያቄ ይጻፉ…", "Ykn gaaffii barreessi…")}
          onChange={e => { setQuestion(e.target.value); setAnswer(""); if (isSpeaking) stop(); }}
          disabled={busy} />
        <button type="submit" disabled={!ready || !question.trim()}
          aria-label={t("Send question", "ጥያቄ ላክ", "Gaaffii ergi")}><Icon name="arrow"/></button>
      </form>
      <div className="suggestions">{questions.map(q =>
        <button key={q} type="button" onClick={() => void ask(q)} disabled={!ready}>{q}</button>)}</div>
      {!answer && !busy && facts && (
        <button className="action briefing" type="button" onClick={() =>
          void ask(t("Weather today?", "የዛሬ የአየር ሁኔታ?", "Haalli qilleensaa har’a?"), true)}>
          <Icon name="play" size={16}/>
          {t("Listen to today’s forecast","የዛሬውን ትንበያ ያዳምጡ","Tilmaama har’aa dhaggeeffadhu")}
        </button>
      )}
      <div role="status">
        {waiting && <p>{t("Checking your question…", "ጥያቄዎን በመመርመር ላይ…", "Gaaffii kee ilaalaa jira…")}</p>}
        {answer && <div className="reply">
          <p>{answer}</p>
          <button className="action" onClick={() => isSpeaking ? stop() : speak(answer, language)}>
            <Icon name={isSpeaking ? "stop" : "play"} size={16}/>
            {isSpeaking ? t("Stop","አቁም","Dhaabi") : t("Listen","አዳምጥ","Dhaggeeffadhu")}
          </button>
        </div>}
        {(listenError || (!answer && voice.error)) && <p className="notice">{listenError || voice.error}</p>}
      </div>
    </section>
  );
}
