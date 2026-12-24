"use client";

import { useState } from "react";
import { referenceCalendars } from "@/lib/agronomy/references";
import { alreadySown, compareWindow, datePrompt, emptyWindow, readinessNote, windowForecast,
  windowIssue, windowStatus, type PlantingWindow } from "@/lib/agronomy/window";
import { stageLabel, type Stage } from "@/lib/agronomy/stages";
import { cropNames, forecastDate, translator, type Crop, type Language } from "@/lib/language";
import type { ComputedFacts } from "@/lib/facts";
import styles from "./PlantingPlanner.module.css";

type Props = {
  language: Language;
  placeName: string;
  crop: Crop;
  stage: Stage | null;
  dates: PlantingWindow;
  onDates: (dates: PlantingWindow) => void;
  onPlan: () => void;
  onShowDays: () => void;
  facts?: ComputedFacts;
};

function Examples({ language, crop }: Pick<Props, "language" | "crop">) {
  const [selected, setSelected] = useState("");
  const t = translator(language);
  const calendar = referenceCalendars.find(item => item.id === selected);
  const range = calendar?.ranges[crop];
  return (
    <details className={styles.examples}>
      <summary>{t("Compare published calendars", "የታተሙ የዘር ወቅቶችን ያነጻጽሩ", "Kalandaroota maxxanfaman wal bira qabaa")}</summary>
      <p>{t("These examples apply only to the named areas and farming systems. They do not set your field dates.",
        "ምሳሌዎቹ ለተጠቀሱት አካባቢዎችና የእርሻ ዘዴዎች ብቻ ናቸው። የእርሻዎን ቀናት አይቀይሩም።",
        "Fakkeenyonni kunneen bakkaafi sirna qonnaa ibsamaniif qofa. Guyyoota lafa keessanii hin jijjiiran.")}</p>
      <select value={selected} onChange={e => setSelected(e.target.value)}
        aria-label={t("Reference area", "የምሳሌ አካባቢ", "Bakka fakkeenyaa")}>
        <option value="">{t("Select an example", "ምሳሌ ይምረጡ", "Fakkeenya filadhu")}</option>
        {referenceCalendars.map(item =>
          <option key={item.id} value={item.id}>{item.label[language]}</option>)}
      </select>
      {calendar && <div role="status">
        <strong>{cropNames[crop][language]} · {calendar.label[language]}</strong>
        <p>{range
          ? range.map(day => day.split("-").reverse().join("/")).join(" – ") +
              t(" (day/month, Gregorian)", " (ቀን/ወር፣ እ.ኤ.አ.)", " (guyyaa/ji’a, A.L.A.)")
          : t("This source gives no dates for this crop.", "ይህ ምንጭ ለዚህ ሰብል ቀናትን አይጠቅስም።",
              "Maddi kun midhaan kanaaf guyyaa hin kennu.")}</p>
        <p>{calendar.note[language]}</p>
        <a href={calendar.url} target="_blank" rel="noreferrer">{t("Read the source", "ምንጩን ያንብቡ", "Madda dubbisaa")} ↗</a>
      </div>}
    </details>
  );
}

export default function PlantingPlanner({ language, placeName, crop, stage, dates, onDates, onPlan, onShowDays, facts }: Props) {
  const t = translator(language);
  const issue = windowIssue(dates);
  const result = compareWindow(dates, facts?.daily ?? []);
  const afterSowing = stage && stage !== "planning";
  const invalid = issue === "reversed" || issue === "invalid";
  return (
    <section className={styles.panel} id="planting" aria-labelledby="planting-title">
      <div className={styles.heading}>
        <h2 id="planting-title">{t("Planting window", "የመዝሪያ ጊዜ", "Yeroo facaasaa")}</h2>
        <span>{cropNames[crop][language]} · {placeName}</span>
      </div>
      {afterSowing ? <div className={styles.sown}>
        <p>{alreadySown(language)}</p>
        <button type="button" onClick={onPlan}>{stageLabel("planning", language)}</button>
      </div> : <>
        <div className={styles.grid}>
          <div className={styles.inputs}>
            <p id="date-hint">{t("Enter local sowing dates for this variety using the Gregorian calendar.",
              "ለዚህ ዝርያ የአካባቢዎን የዘር ቀናት በጎርጎርዮሳዊ ቀን መቁጠሪያ ያስገቡ።",
              "Guyyoota facaasaa sanyii kanaa naannoo keessaniif kalandarii Giriigooriyaaniin galchaa.")}</p>
            <div className={styles.fields}>
              {(["start","end"] as const).map(key =>
                <label key={key}>
                  {key === "start" ? t("Start date","መጀመሪያ ቀን","Guyyaa jalqabaa") : t("End date","መጨረሻ ቀን","Guyyaa dhumaa")}
                  <input type="date" name={key} value={dates[key]} aria-describedby="date-hint date-feedback"
                    aria-invalid={invalid} onChange={e => onDates({ ...dates, [key]: e.target.value })}/>
                </label>
              )}
            </div>
            {issue !== "empty" && <button type="button" onClick={() => onDates(emptyWindow)}>
              {t("Clear dates", "ቀናትን አጽዳ", "Guyyoota haqi")}
            </button>}
          </div>
          <div id="date-feedback" className={styles.feedback} role="status">
            {issue ? <p className={invalid ? styles.error : undefined}>{datePrompt(dates,language)}</p>
              : !result ? <p>{t("Weather and date comparison unavailable.", "የትንበያና የቀን ንጽጽር አልተገኘም።", "Guyyaa fi tilmaama wal bira qabuun hin danda’amne.")}</p>
              : <>
                <strong>{windowStatus(result.status,language)}</strong>
                <p>{windowForecast(result,language)}</p>
                {result.overlap && <a href="#forecast" onClick={onShowDays}>{t("See matching days","የሚዛመዱ ቀናትን ይመልከቱ","Guyyoota ilaalaa")} ↓</a>}
              </>}
          </div>
        </div>
        {result && <div className={styles.strip} aria-hidden="true">
          {facts?.daily.map(d => <div key={d.date} data-included={d.date >= dates.start && d.date <= dates.end}
            title={forecastDate(d.date,language)}/>)}
        </div>}
        <p className={styles.note}>{readinessNote(language)}</p>
        <Examples {...{language,crop}}/>
      </>}
    </section>
  );
}
