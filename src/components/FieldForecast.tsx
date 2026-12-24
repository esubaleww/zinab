import { windowIssue, type PlantingWindow } from "@/lib/agronomy/window";
import { pickDayIcon, type ComputedFacts } from "@/lib/facts";
import { translator, cropNames, forecastDate, type Crop, type Language } from "@/lib/language";
import { fieldCheck } from "@/lib/ai/crops";
import { stageCheck, stageLabel, type Stage } from "@/lib/agronomy/stages";
import { Icon } from "./Icon";

type Props = {
  facts?: ComputedFacts;
  crop: Crop;
  language: Language;
  loading: boolean;
  stage: Stage | null;
  dates: PlantingWindow;
  count: number;
  onCount: (n: number) => void;
};

export default function FieldForecast({ facts, crop, language, loading, stage, dates, count, onCount }: Props) {
  const validWindow = !windowIssue(dates);
  const t = translator(language);
  const measure = (n: number | null | undefined, unit: string) => n == null ? "—" : `${Number(n.toFixed(2))}${unit}`;
  const days = facts?.daily.slice(0, count);

  return <>
    <section id="forecast" className="forecast" aria-busy={loading}>
      <div className="row forecast-title">
        <h2>{t("Field forecast","የእርሻ ትንበያ","Tilmaama qonnaa")}</h2>
        <div className="segments">
          {[5,16].map(n => <button key={n} type="button" aria-pressed={count === n} onClick={() => onCount(n)}>
            {t(`${n} days`,`${n} ቀናት`,`Guyyaa ${n}`)}
          </button>)}
        </div>
      </div>
      {days ? <>
        <div className={`days ${count === 16 ? "extended" : ""}`}>
          {days.map((d,i) => <article key={d.date} className="day">
            <div className="day-date">
              <time dateTime={d.date}>{i === 0 ? t("Today","ዛሬ","Har’a") :
                i === 1 ? t("Tomorrow","ነገ","Boru") : forecastDate(d.date, language, true)}</time>
              <Icon name={d.rainMm == null ? "thermometer" : pickDayIcon(d)} size={26}/>
            </div>
            <p><strong>{measure(d.tMax,"°")}</strong> <span>{measure(d.tMin,"°")}</span></p>
            <div className="rain-line">
              <Icon name="droplet" size={15}/>{measure(d.rainMm," mm")}
              <span>{measure(d.rainProb,"%")}</span>
            </div>
            {validWindow && dates.start <= d.date && d.date <= dates.end &&
              <span className="window-label">{t("Within your dates","በመረጡት ጊዜ ውስጥ","Guyyoota filattan keessa")}</span>}
          </article>)}
        </div>
        <p className="caption">{t("Daily high and low in °C · Precipitation in mm · Peak hourly chance of rain in % · — means unavailable",
          "የቀን ከፍተኛና ዝቅተኛ ሙቀት በ°C · ዝናብ በሚ.ሜ · ከፍተኛ የሰዓት ዝናብ ዕድል በ% · — መረጃ የለም",
          "Ho’a ol’aanaa fi gadi aanaa °C · Rooba mm · Carraa roobaa sa’aatii tokkoo ol’aanaa % · — ragaan hin jiru")}</p>
        <dl className="totals">
          <div><dt>{t("Previous 7 days","ያለፉት 7 ቀናት","Guyyoota 7 darban")}</dt><dd>{measure(facts?.rain7DaysMm," mm")}</dd></div>
          <div><dt>{t("Next 16 days","የሚቀጥሉት 16 ቀናት","Guyyoota 16 dhufan")}</dt><dd>{measure(facts?.rainNext16Mm," mm")}</dd></div>
          <div><dt>{t("Longest run below 1 mm/day in 16 days","በ16 ቀናት ውስጥ ከ1 ሚ.ሜ በታች የሆኑ ተከታታይ ቀናት","Guyyoota 16 keessaa walitti aanan 1 mm gadi")}</dt>
            <dd>{measure(facts?.longestDryRunDays,t(facts?.longestDryRunDays === 1 ? " day" : " days"," ቀናት"," guyyaa"))}</dd></div>
        </dl>
      </> : <p className="placeholder">{loading ? t("Checking weather…","በመፈለግ ላይ…","Barbaadaa jira…") :
        t("No forecast for this location.","የዚህ ቦታ ትንበያ የለም።","Bakka kanaaf tilmaamni hin jiru.")}</p>}
    </section>

    <div id="soil" className="details">
      <section>
        <h2><Icon name="droplet" size={24}/>{t("Soil estimates","የአፈር ግምት","Tilmaama biyyee")}</h2>
        <dl className="totals">
          <div><dt>{t("Moisture","እርጥበት","Jiidhina")}</dt><dd>{measure(facts?.todaySoilMoisturePct,"%")}</dd></div>
          <div><dt>pH</dt><dd>{measure(facts?.soilPh,"")}</dd></div>
          <div><dt>{t("Clay","ሸክላ","Suphee")}</dt><dd>{measure(facts?.soilClayPct,"%")}</dd></div>
          <div><dt>{t("Sand","አሸዋ","Cirracha")}</dt><dd>{measure(facts?.soilSandPct,"%")}</dd></div>
        </dl>
        <p>{t("Moisture estimates show water by volume at 3–9 cm at 15:00 EAT. SoilGrids estimates cover the top 5 cm. A dash means no reading is available.",
          "እርጥበት ከ3–9 ሴ.ሜ ጥልቀት በ15:00 EAT የተገመተ የውሃ መጠን ነው። SoilGrids የላይኛውን 5 ሴ.ሜ ይሸፍናል። ሰረዝ መረጃ እንደሌለ ያሳያል።",
          "Jiidhinni qabee bishaanii gad fageenya 3–9 cm irratti sa’aatii 15:00 EAT tilmaamame. SoilGrids 5 cm isa gubbaa ilaala. — ragaan hin jiru.")}</p>
      </section>
      <section className="crop-check">
        <h2><Icon name="leaf" size={24}/>{cropNames[crop][language]} · {stage ? stageLabel(stage,language) : t("Field check","የእርሻ ምርመራ","Sakatta’a lafa qonnaa")}</h2>
        <p>{stage ? stageCheck(crop,stage,language) : fieldCheck(crop,language)}</p>
        <p>{t("Confirm planting and irrigation decisions with a local development agent who knows your variety and field.",
          "የዘርና የመስኖ ውሳኔዎችን ከአካባቢዎ ልማት ሠራተኛ ጋር ያረጋግጡ።",
          "Murtii facaasa fi jallisii ogeessa misooma naannoo keessanii waliin mirkaneessaa.")}</p>
        <a className="action" href="#crop-guide">{t("Change crop or stage","ሰብል ወይም ደረጃ ቀይር","Midhaan ykn sadarkaa jijjiiri")}<Icon name="arrow" size={17}/></a>
      </section>
    </div>
  </>;
}
