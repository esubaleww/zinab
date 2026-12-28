import type { SoilState } from "@/lib/hooks/useSoil";
import type { ComputedFacts } from "@/lib/facts";
import { ethiopianClock } from "@/lib/ethiopianTime";
import { translator, cropNames, type Language, type Crop } from "@/lib/language";
import { stageCheck, stageLabel, type Stage } from "@/lib/agronomy/stages";
import { fieldCheck } from "@/lib/ai/crops";
import { Icon } from "./Icon";
import styles from "./SoilPanel.module.css";

type Props = {
  soil: SoilState;
  facts?: ComputedFacts;
  loading: boolean;
  language: Language;
  placeName: string;
  crop: Crop;
  stage: Stage | null;
};

export default function SoilPanel({ soil, facts, loading, language, placeName, crop, stage }: Props) {
  const t = translator(language);
  const unavailable = t("Unavailable", "አልተገኘም", "Hin jiru");
  const reading = soil.profile;
  const moisture = facts?.todaySoilMoisturePct;
  const sampleTime = facts && ethiopianClock(facts.daily[0].date + "T15:00:00+03:00", language);
  const properties = [
    ["pH", reading?.ph, ""],
    [t("Clay", "ሸክላ", "Suphee"), reading?.clayPct, "%"],
    [t("Sand", "አሸዋ", "Cirracha"), reading?.sandPct, "%"],
  ] as const;
  const any = properties.some(([, value]) => value != null);
  const complete = properties.every(([, value]) => value != null);
  const depth = reading?.source === "isdasoil" ? "iSDAsoil · 0–20" : "SoilGrids · 0–5";
  const cm = t("cm", "ሴ.ሜ", "cm");

  return (
    <div id="soil" className={styles.details}>
      <section aria-labelledby="soil-title">
        <h2 id="soil-title"><Icon name="sprout" size={24}/>{t("Soil estimates", "የአፈር ግምት", "Tilmaama biyyee")}</h2>
        <div className={styles.moisture}>
          <Icon name="droplet" size={22}/>
          <div>
            <h3>{t("Moisture by volume", "የእርጥበት መጠን", "Jiidhina qabee dhaan")}</h3>
            <p>Open-Meteo · 3–9 {cm}{sampleTime && ` · ${sampleTime} (${t("Ethiopian time", "የኢትዮጵያ ሰዓት", "Sa’aatii Itoophiyaa")})`}</p>
          </div>
          <strong>{loading ? "…" : moisture == null ? unavailable : `${moisture}%`}</strong>
        </div>
        <div aria-live="polite" aria-busy={soil.loading} className={styles.profile}>
          <h3>{placeName}{any && <span> · {depth} {cm}</span>}</h3>
          {any && <dl>
            {properties.map(([name, value, unit]) => <div key={name}>
              <dt>{name}</dt>
              <dd>{value == null ? <span>{unavailable}</span> : name === "pH" ? value.toFixed(1) : value + unit}</dd>
            </div>)}
          </dl>}
          {soil.loading ? <p>{t("Loading pH, clay and sand…", "የአፈር pH፣ ሸክላ እና አሸዋ በመጫን ላይ…", "pH, suphee fi cirracha fidaa jira…")}</p>
            : !complete && <>
              <p>{soil.error === "busy" ? t("Soil service is busy. Try again in a minute.", "የአፈር መረጃ አገልግሎቱ ተጨናንቋል። ከአንድ ደቂቃ በኋላ ይሞክሩ።", "Tajaajilli biyyee hojiin itti baay’ateera. Daqiiqaa tokko booda yaali.")
                : soil.error ? t("Couldn’t load the soil profile.", "የአፈር መረጃ ማግኘት አልተቻለም።", "Odeeffannoo biyyee fiduun hin danda’amne.")
                : any ? t("Only some estimates are available for this point.", "ለዚህ ቦታ የተወሰነ መረጃ ብቻ ተገኝቷል።", "Bakka kanaaf tilmaama muraasa qofatu argame.")
                : t("No pH, clay or sand estimates here. Try a pin inside your field.", "ለዚህ ቦታ የpH፣ የሸክላና የአሸዋ ግምት የለም። በካርታው ላይ ማሳዎን ይምረጡ።", "Bakka kanaaf tilmaamni pH, suphee fi cirrachaa hin jiru. Kaartaa irratti lafa kee filadhu.")}</p>
              <button className={styles.action} type="button" onClick={soil.retry}>
                <Icon name="refresh" size={16}/>{t("Retry soil data", "የአፈር መረጃውን እንደገና ይጫኑ", "Ragaa biyyee irra deebi’i")}
              </button>
            </>}
        </div>
      </section>
      <section className={styles.cropCheck}>
        <h2><Icon name="leaf" size={24}/>{cropNames[crop][language]} · {stage ? stageLabel(stage,language) : t("Field check","የእርሻ ምርመራ","Sakatta’a lafa qonnaa")}</h2>
        <p>{stage ? stageCheck(crop,stage,language) : fieldCheck(crop,language)}</p>
        <p>{t("Confirm planting and irrigation decisions with a local development agent who knows your variety and field.",
          "የዘርና የመስኖ ውሳኔዎችን ከአካባቢዎ ልማት ሠራተኛ ጋር ያረጋግጡ።",
          "Murtii facaasa fi jallisii ogeessa misooma naannoo keessanii waliin mirkaneessaa.")}</p>
        <a className={styles.action} href="#crop-guide">{t("Change crop or stage","ሰብል ወይም ደረጃ ቀይር","Midhaan ykn sadarkaa jijjiiri")}<Icon name="arrow" size={17}/></a>
      </section>
    </div>
  );
}
