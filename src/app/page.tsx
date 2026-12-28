"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import LocationPicker from "@/components/LocationPicker";
import VoiceAssistant from "@/components/VoiceAssistant";
import FieldForecast from "@/components/FieldForecast";
import CropGuide from "@/components/CropGuide";
import PlantingPlanner from "@/components/PlantingPlanner";
import { emptyWindow } from "@/lib/agronomy/window";
import type { Stage } from "@/lib/agronomy/stages";
import { useConditions } from "@/lib/hooks/useConditions";
import { useSoil } from "@/lib/hooks/useSoil";
import { useDistrict } from "@/lib/hooks/useDistrict";
import { languageNames, languages, translator, type Language, type Crop } from "@/lib/language";
import { ethiopianClock, ethiopianDay } from "@/lib/ethiopianTime";
import { DEFAULT_PRESET } from "@/lib/presets";
import { coordinates, placeLabel, samePoint, type Place } from "@/lib/places";

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [place, setPlace] = useState<Place>(DEFAULT_PRESET);
  const [crop, setCrop] = useState<Crop>("Teff");
  const [stage, setStage] = useState<Stage | null>(null);
  const [dates, setDates] = useState(emptyWindow);
  const [count, setCount] = useState(5);
  function changeStage(next: Stage | null) {
    if (next && next !== "planning") setDates(emptyWindow);
    setStage(next);
  }
  function changePlace(next: Place) {
    if (!samePoint(place, next)) {
      setStage(null);
      setDates(emptyWindow);
    }
    setPlace(next);
  }
  function changeCrop(next: Crop) {
    if (next !== crop) {
      setStage(null);
      setDates(emptyWindow);
    }
    setCrop(next);
  }
  const t = translator(language);
  const district = useDistrict(place);
  const location = placeLabel(place, district, language);
  const { snapshot, loading, error, refresh } = useConditions(place.lat, place.lon);
  const soil = useSoil(place.lat, place.lon);
  const facts = snapshot ? {
    ...snapshot.facts,
    soilSource: soil.profile?.source,
    soilPh: soil.profile?.ph ?? null,
    soilClayPct: soil.profile?.clayPct ?? null,
    soilSandPct: soil.profile?.sandPct ?? null,
  } : undefined;
  const active = `${place.lat}/${place.lon}/${crop}/${language}/${stage}/${dates.start}/${dates.end}`;

  useEffect(() => { document.documentElement.lang = language; }, [language]);

  return (
    <main lang={language}>
      <div className="landscape" id="overview">
        <Image src="/hero.avif" alt="" fill sizes="100vw" preload className="fields"/>
        <div className="frame">
          <header>
            <a className="wordmark" href="#overview">
              <span><Icon name="leaf" size={24}/></span>zinab
            </a>
            <nav aria-label={t("Field information","የእርሻ መረጃ","Odeeffannoo qonnaa")}>
              <a href="#crop-guide"><Icon name="leaf" size={17}/>{t("My crop","ሰብሌ","Midhaan koo")}</a>
              <a href="#forecast"><Icon name="cloud" size={17}/>{t("Forecast","ትንበያ","Tilmaama")}</a>
              <a href="#soil"><Icon name="droplet" size={17}/>{t("Soil","አፈር","Biyyee")}</a>
            </nav>
            <div className="settings">
              <LocationPicker place={place} label={location} onSelect={changePlace} language={language}/>
              <label className="language">
                <Icon name="globe" size={18}/>
                <select value={language} aria-label="Language · ቋንቋ · Afaan"
                  onChange={e => setLanguage(e.target.value as Language)}>
                  {languages.map(l => <option key={l} value={l} lang={l}>{languageNames[l]}</option>)}
                </select>
              </label>
            </div>
          </header>
          <div className="top-grid">
            <section aria-busy={loading} className="overview">
              <div className="eyebrow">
                <span className="dot"/>
                {facts ? ethiopianDay(facts.daily[0].date, language) :
                  t("Field weather","የእርሻ አየር ሁኔታ","Haala qilleensa qonnaa")}
              </div>
              <h1>{place.field && !district ? t("Your field today", "ማሳዎ ዛሬ", "Lafti keessan har’a") :
                language === "en" ? <>Today in <em>{location.name}</em></> :
                language === "am" ? <><em>{location.name}</em> ዛሬ</> : <><em>{location.name}</em> har’a</>}</h1>
              <div className="field-location">
                <Icon name="location" size={17}/>
                <div>
                  <span role="status">{location.detail}</span>
                  {(place.field || place.displayName) && <details>
                    <summary>{t("Location details","የቦታ ዝርዝር","Bal’ina bakka")}</summary>
                    {place.displayName && <p>{place.displayName}</p>}
                    <p>{coordinates(place)}</p>
                  </details>}
                </div>
              </div>
              {error ? (
                <div role="alert" className="unavailable">
                  <p>{t("Forecast unavailable. Check your connection or choose another location.",
                    "ትንበያው አልተገኘም። ግንኙነትዎን ያረጋግጡ ወይም ሌላ ቦታ ይምረጡ።",
                    "Tilmaamni hin argamne. Intarneetii ilaalaa ykn bakka biraa filadhaa.")}</p>
                  <button className="retry" onClick={refresh}><Icon name="refresh"/>{t("Try again","እንደገና ሞክር","Irra deebi’i")}</button>
                </div>
              ) : <>
                <dl className="metrics">
                  {([
                    ["thermometer", t("Today's high", "ከፍተኛ ሙቀት", "Ho’a ol’aanaa"), facts?.todayTemp,"°C"],
                    ["rain",t("Rainfall","ዝናብ","Rooba"),facts?.rainTodayMm,"mm"],
                    ["droplet",t("Soil moisture","የአፈር እርጥበት","Jiidhina biyyee"),facts?.todaySoilMoisturePct,"%"],
                  ] as const).map(([icon,label,value,unit]) => <div key={icon}>
                    <dt><Icon name={icon} size={21}/>{label}</dt>
                    <dd>{value == null ? "—" : <>{value}<small>{unit}</small></>}</dd>
                  </div>)}
                </dl>
                <div className="update" role="status">
                  {snapshot ? <button disabled={loading} onClick={refresh}>
                    <Icon name="refresh" size={16}/>
                    <span>{t("Updated","የታደሰው","Kan haarome")} <time dateTime={snapshot.fetchedAt}>{ethiopianClock(snapshot.fetchedAt, language)}</time>
                      {" · "}{t("Ethiopian time","የኢትዮጵያ ሰዓት","Sa’aatii Itoophiyaa")}</span>
                  </button> : t("Loading forecast…","ትንበያ በመጫን ላይ…","Tilmaama fidaa jira…")}
                </div>
              </>}
            </section>
            <VoiceAssistant key={active} language={language} crop={crop} onCrop={changeCrop} facts={facts} stage={stage}
              dates={dates} loading={loading} onRetry={refresh} fetchedAt={snapshot?.fetchedAt} area={district?.woreda ??
                (place.field || place.displayName ? t("your field", "ማሳዎ", "lafa keessanii") : place.name)}/>
          </div>
        </div>
      </div>
      <div className="frame">
        <CropGuide language={language} crop={crop} onCrop={changeCrop} stage={stage} onStage={changeStage}/>
        <PlantingPlanner key={`${place.lat}/${place.lon}/${crop}`} language={language}
          placeName={location.name} crop={crop} stage={stage} dates={dates} onDates={setDates}
          onPlan={() => changeStage("planning")} onShowDays={() => setCount(16)} facts={facts}/>
        <FieldForecast language={language} facts={facts} crop={crop} loading={loading}
          placeName={location.name} soil={soil} onRetry={refresh}
          stage={stage} dates={dates} count={count} onCount={setCount}/>
        <footer>
          <div className="source">{t("Data from","የመረጃ ምንጭ","Madda ragaa")} <a href="https://open-meteo.com/">Open-Meteo</a> · <a href="https://www.isric.org/explore/soilgrids">ISRIC SoilGrids</a> · <a href="https://www.isda-africa.com/isdasoil/isdasoil-on-aws/">iSDAsoil</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></div>
          <details>
            <summary>{t("District boundaries","የወረዳ ወሰኖች","Daangaa aanaa")}</summary>
            <p><a href="https://data.humdata.org/dataset/cod-ab-eth">CSA &amp; BoFED · Ethiopia COD-AB via HDX</a> · <a href="https://creativecommons.org/licenses/by/3.0/igo/">CC BY 3.0 IGO</a></p>
            <p>{t("Boundaries are rounded for local lookup and may have changed. For reference only.",
              "ወሰኖች ለቦታ ፍለጋ ተቀናብረዋል። ለማጣቀሻ ብቻ ናቸው፤ ሊቀየሩም ይችላሉ።",
              "Daangaawwan barbaachaaf qophaa’an kun jijjiiramuu danda’u. Odeeffannoo qofaaf ta’u.")}</p>
            <p lang="en">The boundaries and names shown and the designations used on this data do not imply official endorsement or acceptance by the United Nations. Reference to ‘contested areas’ are understood within the context of the Pretoria Agreement [Article 10, 2022].</p>
          </details>
          <details><summary>{t("Privacy & data","ግላዊነትና መረጃ","Iccitii fi ragaa")}</summary>
            <p>{t("Forecasts use your selected coordinates. Saved places stay in this browser. Search and map services receive place queries or map areas. Unrecognized questions may go to Groq. Speech uses Gemini or Addis AI. Avoid sharing personal details.",
              "የተመረጠው ቦታ ለትንበያ ይላካል። ያስቀመጧቸው ቦታዎች በዚህ አሳሽ ይቀመጣሉ። ፍለጋውና ካርታው የቦታ መረጃ ይቀበላሉ። ያልታወቁ ጥያቄዎች ወደ Groq ሊላኩ ይችላሉ። ድምፅ Gemini ወይም Addis AI ይጠቀማል። የግል መረጃ አይግለጹ።",
              "Tilmaamni bakka filatte fayyadama. Bakkeewwan olkaa’an biraawzara kana keessa turu. Barbaachii fi kaartaan odeeffannoo bakka argatu. Gaaffiin hin hubatamne gara Groq ergamuu danda’a. Sagaleef Gemini ykn Addis AI fayyadamna. Odeeffannoo dhuunfaa hin kenninaa.")}</p>
          </details>
        </footer>
      </div>
    </main>
  );
}
