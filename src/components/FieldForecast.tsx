import { windowIssue, type PlantingWindow } from "@/lib/agronomy/window";
import { forecastPeriod, type ComputedFacts } from "@/lib/facts";
import { ethiopianDay } from "@/lib/ethiopianTime";
import { translator, weekdays, type Crop, type Language } from "@/lib/language";
import type { SoilState } from "@/lib/hooks/useSoil";
import type { Stage } from "@/lib/agronomy/stages";
import { Icon } from "./Icon";
import SoilPanel from "./SoilPanel";
import styles from "./FieldForecast.module.css";

type Props = {
  facts?: ComputedFacts;
  placeName: string;
  soil: SoilState;
  crop: Crop;
  language: Language;
  loading: boolean;
  stage: Stage | null;
  dates: PlantingWindow;
  count: number;
  onCount: (n: number) => void;
  onRetry: () => void;
};

function measure(value: number | null | undefined, unit = "") {
  return value == null ? "—" : Number(value.toFixed(2)) + unit;
}

function Temperature({ low, high, range }: {
  low: number | null;
  high: number | null;
  range: ReturnType<typeof forecastPeriod>["range"];
}) {
  const span = range && range.high - range.low;
  return <div className={styles.temperatures}>
    <span>{measure(low, "°")}</span>
    {low != null && high != null && range && span ? <span className={styles.track} aria-hidden="true">
      <span style={{ left: `${100 * (low - range.low) / span}%`, right: `${100 * (range.high - high) / span}%` }}/>
    </span> : null}
    <span className={styles.separator}>/</span>
    <strong>{measure(high, "°")}</strong>
  </div>;
}

export default function FieldForecast(props: Props) {
  const { facts, placeName, language, loading, dates, count, onCount, onRetry } = props;
  const t = translator(language);
  const period = facts && forecastPeriod(facts.daily, count);
  const validWindow = !windowIssue(dates);
  const mm = t(" mm", " ሚ.ሜ", " mm");
  const run = period?.rain?.longest;
  const incomplete = t("Incomplete", "ያልተሟላ", "Guutuu miti");

  return <>
    <section id="forecast" className={styles.forecast} aria-busy={loading} aria-labelledby="forecast-title">
      <div className={styles.heading}>
        <div>
          <h2 id="forecast-title">{t("Field forecast","የእርሻ ትንበያ","Tilmaama qonnaa")}</h2>
          <p><Icon name="location" size={16}/>{placeName}</p>
        </div>
        <div className={styles.segments} role="group" aria-label={t("Forecast length", "የትንበያ ጊዜ", "Yeroo tilmaamaa")}>
          {[5, 16].map(n => <button key={n} type="button" aria-pressed={count === n} onClick={() => onCount(n)}>
            {t(`${n} days`, `${n} ቀናት`, `Guyyaa ${n}`)}
          </button>)}
        </div>
      </div>
      {period ? <div className={styles.sheet}>
        <table aria-labelledby="forecast-title" aria-describedby="forecast-note">
          <thead><tr>
            <th scope="col">{t("Day", "ቀን", "Guyyaa")} <span>({t("E.C.", "ዓ.ም.", "A.L.I.")})</span></th>
            <th scope="col">{t("Low / High", "ዝቅተኛ / ከፍተኛ", "Gadi / Ol")} <span>°C</span></th>
            <th scope="col"><Icon name="rain" size={18}/>{t("Rain", "ዝናብ", "Rooba")} <span>{mm.trim()}</span></th>
            <th scope="col">{t("Peak chance", "ከፍተኛ ዕድል", "Carraa ol’aanaa")}</th>
          </tr></thead>
          <tbody>
            {period.days.map((day, i) => {
              const within = validWindow && dates.start <= day.date && day.date <= dates.end;
              const weekday = weekdays[language][new Date(day.date).getUTCDay()];
              const label = i === 0 ? t("Today", "ዛሬ", "Har’a") : i === 1 ? t("Tomorrow", "ነገ", "Boru") : weekday;
              return <tr key={day.date} data-within={within || undefined}>
                <th scope="row">
                  <time dateTime={day.date} title={ethiopianDay(day.date, language)}>
                    {label} <span>{ethiopianDay(day.date, language, true)}</span>
                  </time>
                  {within && <span className={styles.window}>
                    <Icon name="sprout" size={15}/>
                    <span>{t("Within your dates", "በመረጡት ጊዜ ውስጥ", "Guyyoota filattan keessa")} · </span>{day.date}
                  </span>}
                </th>
                <td><Temperature low={day.tMin} high={day.tMax} range={period.range}/></td>
                <td className={styles.amount}>{measure(day.rainMm)}</td>
                <td><div className={styles.chance}>
                  {day.rainProb != null && <span aria-hidden="true" className={styles.track}>
                    <span style={{ width: `${day.rainProb}%` }}/>
                  </span>}
                  <span>{measure(day.rainProb, "%")}</span>
                </div></td>
              </tr>;
            })}
          </tbody>
        </table>
        <dl className={styles.summary} aria-live="polite">
          <div>
            <dt>{t(`Rain over ${count} days`, `የ${count} ቀናት ዝናብ`, `Rooba guyyoota ${count}`)}</dt>
            <dd>{period.rain ? measure(period.rain.total, mm) : <span>{incomplete}</span>}</dd>
          </div>
          <div>
            <dt>{t("Longest stretch below 1 mm/day", "ከ1 ሚ.ሜ በታች የሚዘንብባቸው ተከታታይ ቀናት", "Guyyoota walitti aanan roobni 1 mm gadi ta’e")}</dt>
            <dd>{run == null ? <span>{incomplete}</span> :
              measure(run, t(run === 1 ? " day" : " days", run === 1 ? " ቀን" : " ቀናት", " guyyaa"))}</dd>
          </div>
          <div>
            <dt>{t("Rain in the previous 7 days", "ያለፉት 7 ቀናት ዝናብ", "Rooba guyyoota 7 darbanii")}</dt>
            <dd>{facts?.rain7DaysMm == null ? <span>{incomplete}</span> : measure(facts.rain7DaysMm, mm)}</dd>
          </div>
        </dl>
        <p id="forecast-note" className={styles.note}>{t(
          "The forecast starts today. Peak chance is the highest hourly chance of rain. A dash means data is missing.",
          "ትንበያው ከዛሬ ይጀምራል። ከፍተኛ ዕድል በቀኑ ውስጥ ያለው ከፍተኛው የአንድ ሰዓት የዝናብ ዕድል ነው። ሰረዝ መረጃ እንደሌለ ያሳያል።",
          "Tilmaamni har’a jalqaba. Carraan ol’aanaan carraa roobaa sa’aatii tokko keessatti isa guddaadha. Sararri ragaan akka hin jirre agarsiisa.",
        )}</p>
      </div> : <div role="status" className={styles.offline}>
        {loading ? t("Loading forecast…", "ትንበያ በመጫን ላይ…", "Tilmaama fidaa jira…") : <>
          {t("No forecast for this location.", "ለዚህ ቦታ ትንበያ የለም።", "Bakka kanaaf tilmaamni hin jiru.")}
          <button type="button" onClick={onRetry}><Icon name="refresh" size={16}/>{t("Try again", "እንደገና ሞክር", "Irra deebi’i")}</button>
        </>}
      </div>}
    </section>
    <SoilPanel {...props}/>
  </>;
}
