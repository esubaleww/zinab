"use client";

import { useEffect, useRef, useState } from "react";
import { RECORDING_LIMIT_SECONDS, useVoiceAssistant } from "@/lib/hooks/useVoiceAssistant";
import { useSpeakText } from "@/lib/hooks/useSpeakText";
import { answerFor } from "@/lib/ai/answer";
import { briefingParagraphs } from "@/lib/ai/briefing";
import { interpret, type Intent } from "@/lib/ai/intent";
import { prepareReply, quickQuestions } from "@/lib/ai/questions";
import type { ComputedFacts } from "@/lib/facts";
import { languageNames, translator, type Language, type Crop } from "@/lib/language";
import { stageLabel, type Stage } from "@/lib/agronomy/stages";
import { windowIssue, type PlantingWindow } from "@/lib/agronomy/window";
import { CropSelect } from "./CropGuide";
import { Icon } from "./Icon";
import styles from "./VoiceAssistant.module.css";

interface Props {
  language: Language;
  facts?: ComputedFacts;
  fetchedAt?: string;
  loading: boolean;
  onRetry: () => void;
  area: string;
  crop: Crop;
  stage: Stage | null;
  dates: PlantingWindow;
  onCrop: (value: Crop) => void;
}

type Reply = ReturnType<typeof prepareReply> & { question: string; autoplay: boolean; soilIntent?: Intent };
type Draft = { text: string; original?: string };

export default function VoiceAssistant(props: Props) {
  const { language, crop, onCrop, stage, dates } = props;
  const t = translator(language);
  // A forecast refresh replaces old answers and stops audio, but keeps unsent text.
  const [draft, setDraft] = useState<Draft>({ text: "" });

  return (
    <section className={styles.panel} id="ask" aria-labelledby="ask-title">
      <div className={styles.heading}>
        <h2 id="ask-title">{t("Ask Zinab", "ዝናብን ይጠይቁ", "Zinab gaafadhu")}</h2>
        <CropSelect {...{ crop, language, onCrop }}/>
      </div>
      <div className={styles.context}>
        <a href="#crop-guide">
          <Icon name="leaf" size={16}/>
          {stage ? stageLabel(stage, language) : t("Choose a stage", "ደረጃ ይምረጡ", "Sadarkaa filadhu")}
          <Icon name="chevron" size={14}/>
        </a>
        <a href="#planting">
          <Icon name="calendar" size={16}/>
          {windowIssue(dates) ? t("Planting window", "የመዝሪያ ጊዜ", "Yeroo facaasaa") :
            t("Edit dates", "ቀናትን ያስተካክሉ", "Guyyoota sirreessi")}
          <Icon name="chevron" size={14}/>
        </a>
      </div>
      <AskSession key={props.fetchedAt} {...props} draft={draft} setDraft={setDraft}/>
    </section>
  );
}

type SessionProps = Props & { draft: Draft; setDraft: (draft: Draft) => void };

function AskSession({ language, crop, stage, dates, facts, fetchedAt, area, loading, onRetry, draft, setDraft }: SessionProps) {
  const t = translator(language);
  const [reply, setReply] = useState<Reply | null>(null);
  const [waiting, setWaiting] = useState(false);
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const microphone = useRef<HTMLButtonElement>(null);
  const playback = useSpeakText();
  const voice = useVoiceAssistant(text => void ask(text, "voice"), language);
  const recording = voice.phase === "recording";
  const busy = waiting || voice.phase !== "idle";
  const ready = !!facts && !!fetchedAt && !busy;
  const seconds = RECORDING_LIMIT_SECONDS;

  useEffect(() => () => request.current?.abort(), []);

  function show(question: string, paragraphs: string[], intent: Intent | null, autoplay: boolean) {
    if (!fetchedAt) return;
    const topic = intent?.topic ?? "weather";
    const response = prepareReply(paragraphs, topic, language, fetchedAt);
    setReply({ question, ...response, autoplay, soilIntent: intent?.topic === "soil" ? intent : undefined });
    if (autoplay) void playback.speak(response.spoken, language);
  }

  function briefing() {
    if (!facts || !fetchedAt) return;
    show("", briefingParagraphs({ facts, fetchedAt, place: area, language, crop, stage }), null, true);
  }

  async function ask(raw: string, source: "typed" | "voice" | "suggestion") {
    const text = raw.trim();
    if (!text || !facts || !fetchedAt) return;
    voice.clearError();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const forecastDates = facts.daily.map(d => d.date);
    let intent = interpret(text, forecastDates);
    if (intent.topic === "unknown" && intent.period !== "unsupported") {
      setWaiting(true);
      try {
        const res = await fetch("/api/text-ask", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]),
        });
        if (res.ok) intent = interpret(text, forecastDates, (await res.json()).topic);
      } catch {
        // The localized unknown-topic answer is still available offline.
      }
    }
    if (controller.signal.aborted) return;
    setWaiting(false);
    if (source === "typed") setDraft({ text: draft.original ?? "" });
    const today = intent.topic === "weather" && intent.period === "day" && intent.day === 0 &&
      !intent.mentionedCrops?.some(value => value !== crop);
    show(text, today ? briefingParagraphs({ facts, fetchedAt, place: area, language, crop, stage }) :
      [answerFor(intent, facts, crop, language, stage, dates)], intent, source === "voice");
  }

  function cancel() {
    request.current?.abort();
    setWaiting(false);
    voice.cancel();
    requestAnimationFrame(() => (waiting ? input : microphone).current?.focus());
  }

  function returnToQuestion(edit: boolean) {
    playback.stop();
    voice.clearError();
    if (edit && reply && draft.text !== reply.question) {
      // Keep the original draft available while correcting a voice or suggested question.
      setDraft({ text: reply.question, original: draft.original ?? draft.text });
    }
    setReply(null);
    requestAnimationFrame(() => (edit ? input : microphone).current?.focus());
  }

  if (reply) {
    // The soil profile can finish or be retried after the weather has arrived.
    const current = reply.soilIntent && facts && fetchedAt
      ? { ...reply, ...prepareReply([answerFor(reply.soilIntent, facts, crop, language)], "soil", language, fetchedAt) }
      : reply;
    return <Answer reply={current} language={language} playback={playback} onReturn={returnToQuestion}/>;
  }

  const action = {
    idle: t("Tap to speak", "ለመናገር ይንኩ", "Dubbachuuf tuqi"),
    preparing: t("Getting ready…", "በዝግጅት ላይ…", "Qophaa’aa jira…"),
    recording: t("Tap to finish", "ለመጨረስ ይንኩ", "Xumuruuf tuqi"),
    transcribing: t("Transcribing…", "ወደ ጽሑፍ በመቀየር ላይ…", "Gara barreeffamaatti jijjiiraa jira…"),
  }[voice.phase];

  return (
    <div onKeyDown={event => { if (busy && event.key === "Escape") cancel(); }}>
      <button type="button" ref={microphone} className={styles.mic} data-phase={voice.phase}
        aria-disabled={!ready && !recording} aria-pressed={recording}
        onClick={() => {
          if (recording) voice.stopRecording();
          else if (ready) void voice.startRecording();
        }}>
        <span className={styles.micIcon}><Icon name={recording ? "stop" : "mic"} size={24}/></span>
        <span>
          <span aria-live="polite">{action}</span>
          <small>
            {languageNames[language]} · {recording
              ? <span role="timer">0:{String(voice.elapsed).padStart(2, "0")} / 0:{seconds}</span>
              : t(`Up to ${seconds}s`, `እስከ ${seconds} ሰከንድ`, `Hanga sekondii ${seconds}`)}
          </small>
        </span>
        <span className={styles.wave} aria-hidden="true">
          {[6,10,16,9,18,27,13,7,16,28,38,22,12,25,32,18,9,14,19,10,6].map((h,i) =>
            <i key={i} style={{ height: h, animationDelay: `-${i * .13}s` }}/>)}
        </span>
      </button>

      {busy && <div className={styles.pending}>
        <span role="status">{waiting && t("Checking your question…", "ጥያቄዎን በመመርመር ላይ…", "Gaaffii kee ilaalaa jira…")}</span>
        <button type="button" autoFocus={waiting} onClick={cancel}>{t("Cancel", "ይቅር", "Haqi")}</button>
      </div>}
      {voice.error && <p role="alert" className={styles.notice}>{voice.error}</p>}

      <form className={styles.entry} onSubmit={e => { e.preventDefault(); if (ready) void ask(draft.text, "typed"); }}>
        <input ref={input} aria-label={t("Your question", "ጥያቄዎ", "Gaaffii kee")}
          value={draft.text} maxLength={360} autoComplete="off" enterKeyHint="send"
          placeholder={t("Or type a question…", "ወይም ጥያቄ ይጻፉ…", "Ykn gaaffii barreessi…")}
          onChange={e => { setDraft({ ...draft, text: e.target.value }); voice.clearError(); }} readOnly={busy} disabled={!facts}/>
        <button type="submit" disabled={!ready || !draft.text.trim()}
          aria-label={t("Send question", "ጥያቄ ላክ", "Gaaffii ergi")}><Icon name="arrow" size={21}/></button>
      </form>
      {draft.original && <button type="button" className={styles.restore} disabled={!ready}
        onClick={() => { setDraft({ text: draft.original ?? "" }); input.current?.focus(); }}>
        {t("Restore my draft", "የጻፍኩትን መልስ", "Gaaffii ani barreesse deebisi")}
      </button>}

      {!facts ? <div className={styles.offline} role="status">
        {loading ? t("Loading forecast…", "ትንበያ በመጫን ላይ…", "Tilmaama fidaa jira…") : <>
          {t("Load a forecast to ask a question.", "ጥያቄ ለመጠየቅ ትንበያውን ይጫኑ።", "Gaaffii gaafachuuf tilmaama fidi.")}
          <button type="button" onClick={onRetry}><Icon name="refresh" size={16}/>{t("Try again", "እንደገና ሞክር", "Irra deebi’i")}</button>
        </>}
      </div> : <>
        <div className={styles.prompts} role="group" aria-label={t("Quick questions", "አጭር ጥያቄዎች", "Gaaffilee gabaabaa")}>
          {quickQuestions(language).map(({ icon, text }) =>
            <button key={icon} type="button" disabled={!ready} onClick={() => void ask(text, "suggestion")}>
              <Icon name={icon} size={19}/>{text}
            </button>)}
        </div>
        <button className={styles.briefing} type="button" disabled={!ready} onClick={briefing}>
          <Icon name="speaker" size={19}/>
          {t("Listen to today’s forecast", "የዛሬውን ትንበያ ያዳምጡ", "Tilmaama har’aa dhaggeeffadhu")}
        </button>
      </>}
    </div>
  );
}

function Answer({ reply, language, playback, onReturn }: {
  reply: Reply;
  language: Language;
  playback: ReturnType<typeof useSpeakText>;
  onReturn: (edit: boolean) => void;
}) {
  const t = translator(language);
  const listen = useRef<HTMLButtonElement>(null);
  const playing = playback.phase !== "idle";

  useEffect(() => {
    const button = listen.current;
    if (!button || document.activeElement !== document.body) return;
    button.focus({ preventScroll: true });
    const rect = button.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom + 140 > window.innerHeight) {
      button.scrollIntoView({ block: "start" });
    }
  }, []);

  return (
    <div className={styles.answer}>
      <div className={styles.toolbar}>
        <button type="button" ref={listen} className={styles.play}
          aria-describedby={reply.autoplay ? undefined : "ask-reply"}
          onClick={() => playing ? playback.stop() : void playback.speak(reply.spoken, language)}>
          <Icon name={playing ? "stop" : "speaker"} size={17}/>
          {playing ? t("Stop", "ያቁሙ", "Dhaabi") : t("Listen", "ያዳምጡ", "Dhaggeeffadhu")}
          {playback.phase === "loading" && <span aria-hidden="true" className={styles.spinner}/>}
        </button>
        <button type="button" onClick={() => onReturn(false)}>
          <Icon name="plus" size={17}/>{t("New question", "አዲስ ጥያቄ", "Gaaffii haaraa")}
        </button>
      </div>
      {playback.error && <p role="alert" className={styles.notice}>{playback.error}</p>}
      <div className={styles.question}>
        <h3>{reply.question || t("Today’s forecast", "የዛሬ ትንበያ", "Tilmaama har’aa")}</h3>
        {reply.question && <button type="button" onClick={() => onReturn(true)}
          aria-label={t("Edit question", "ጥያቄዎን ያስተካክሉ", "Gaaffii sirreessi")}><Icon name="edit" size={17}/></button>}
      </div>
      <div id="ask-reply" className={styles.body}>
        {reply.paragraphs.map((paragraph, i) => <p key={i}>
          {paragraph.split(/(-?\d+(?:\.\d+)?(?:°C|%| mm\b| ሚ\.ሜ))/gu).map((part, index) =>
            index % 2 ? <strong key={index}>{part}</strong> : part)}
        </p>)}
      </div>
    </div>
  );
}
