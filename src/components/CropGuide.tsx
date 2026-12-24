"use client";

import { stageCheck, stageLabel, stageMarker, stages, type Stage } from "@/lib/agronomy/stages";
import { cropNames, crops, translator, type Crop, type Language } from "@/lib/language";
import { Icon } from "./Icon";
import styles from "./CropGuide.module.css";

export function CropSelect({ crop, language, onCrop }: {
  crop: Crop;
  language: Language;
  onCrop: (crop: Crop) => void;
}) {
  const t = translator(language);
  return (
    <label className="pill crop">
      <Icon name="leaf" size={18} />
      <select value={crop} aria-label={t("Crop", "ሰብል", "Midhaan")}
        onChange={e => onCrop(e.target.value as Crop)}>
        {crops.map(value => <option key={value} value={value}>{cropNames[value][language]}</option>)}
      </select>
    </label>
  );
}

// Simplified silhouettes illustrate the sequence. The text describes each crop.
function StageIcon({ stage }: { stage: Stage }) {
  const tall = stage === "flowering" || stage === "grainFill" || stage === "maturity";
  return (
    <svg viewBox="0 0 52 48" width="52" height="48" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 41q20-5 40 0M15 45q11-3 22 0" opacity=".5" />
      {stage === "planning" ? <>
        <path d="M11 33q-4-8 6-8q4 9-6 8ZM26 29q-4-9 6-10q4 9-6 10ZM37 35q-2-8 8-6q1 9-8 6Z" fill="#e8ba5c"/>
        <path d="M11 15l2 4m8-10 2 4m15-3 2 4" opacity=".55"/>
      </> : stage === "emergence" ? <>
        <path d="M26 38V27Q12 27 10 17q14-1 16 10Q28 12 43 12Q41 25 26 27" fill="#add771"/>
      </> : <>
        <path d={tall ? "M26 38V12" : "M26 38V25Q21 14 26 7Q32 17 26 25"} fill="#add771"/>
        <path d="M26 36Q14 35 8 24Q19 24 26 36M26 31Q30 20 45 20Q39 30 26 31" fill={stage === "maturity" ? "#e8ba5c" : "#add771"}/>
        {tall && <>
          <path d="M26 25Q18 21 18 16Q23 16 26 21" fill="#add771" />
          {[0,1,2].map(i => <path key={i} transform={`translate(0 ${i * 4.6})`}
            d="M26 10Q20 10 20 4Q25 4 26 10Q27 4 32 4Q32 10 26 10Z"
            fill={stage === "maturity" ? "#e8ba5c" : "#add771"}/>)}
          {stage === "flowering" && <path d="M13 11h4m-2-2v4m20-6h4m-2-2v4" stroke="#c58612"/>}
        </>}
      </>}
    </svg>
  );
}

type Props = {
  language: Language;
  crop: Crop;
  stage: Stage | null;
  onCrop: (crop: Crop) => void;
  onStage: (stage: Stage | null) => void;
};

export default function CropGuide({ language, crop, stage, onCrop, onStage }: Props) {
  const t = translator(language);
  return (
    <section id="crop-guide" aria-labelledby="guide-title" className={styles.guide}>
      <div className="row">
        <h2 id="guide-title">{t("Crop growth stages", "የሰብል ዕድገት ደረጃዎች", "Sadarkaalee guddina midhaanii")}</h2>
        <CropSelect {...{ crop, language, onCrop }}/>
      </div>
      <p className={styles.help}>{t("Choose the stage that matches what you see in the field.",
        "በእርሻዎ ላይ ከሚያዩት ጋር የሚዛመደውን ደረጃ ይምረጡ።",
        "Sadarkaa waan dirree irratti argitan wajjin walsimu filadhaa.")}</p>
      <div className={styles.stages} role="radiogroup" aria-labelledby="guide-title">
        {stages.map(value => (
          <label key={value} className={styles.choice}>
            <input type="radio" name="growth-stage" value={value}
              checked={value === stage} onChange={() => onStage(value)}/>
            <StageIcon stage={value}/>
            <span>{stageLabel(value, language)}</span>
          </label>
        ))}
      </div>
      {stage && <div className={styles.summary} aria-live="polite">
        <div>
          <strong>{cropNames[crop][language]} · {stageLabel(stage, language)}</strong>
          <p>{stageMarker(crop, stage, language)}</p>
        </div>
        <div>
          <strong>{t("What to check", "ምን ይመርምሩ?", "Maal ilaaltu?")}</strong>
          <p>{stageCheck(crop, stage, language)}</p>
        </div>
        <button type="button" onClick={() => onStage(null)}>
          {t("Clear stage", "ደረጃውን አጽዳ", "Sadarkaa haqi")}
        </button>
      </div>}
    </section>
  );
}
