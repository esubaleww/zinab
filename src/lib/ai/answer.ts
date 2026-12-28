import { precipitation, type ComputedFacts } from "../facts";
import { translator, cropNames, type Language, type Crop } from "../language";
import { fieldCheck } from "./crops";
import { stageCheck, stageLabel, stageMarker, type Stage } from "../agronomy/stages";
import { alreadySown, compareWindow, datePrompt, emptyWindow, readinessNote, windowForecast,
  windowStatus, type PlantingWindow } from "../agronomy/window";
import type { Intent } from "./intent";

export function answerFor(
  intent: Intent, facts: ComputedFacts, crop: Crop, language: Language,
  stage: Stage | null = null, dates: PlantingWindow = emptyWindow,
) {
  const { topic, period, day } = intent;
  const t = translator(language);
  const missing = t("No data for that measurement.", "ለዚህ መለኪያ መረጃ የለም።", "Safartuu kanaaf odeeffannoon hin jiru.");
  const unsupported = t("I can’t check that time period. Try today, tomorrow or a forecast date.",
    "ለዚያ ጊዜ መረጃ የለኝም። ስለዛሬ፣ ነገ ወይም በትንበያው ስላለ ቀን ይጠይቁ።",
    "Yeroo sanaaf ragaan hin jiru. Waa’ee har’aa, boruu ykn guyyaa tilmaamaa gaafadhaa.");
  if (period === "unsupported") return unsupported;
  if ((topic === "planting" || topic === "growth" || topic === "irrigation") &&
      intent.mentionedCrops?.some(value => value !== crop)) {
    const selected = cropNames[crop][language];
    return t(
      `The selected crop is ${selected}. Choose the crop you are asking about, then ask again.`,
      `የተመረጠው ሰብል ${selected} ነው። የሚጠይቁትን ሰብል መርጠው እንደገና ይጠይቁ።`,
      `Midhaan filatame ${selected} dha. Midhaan waa’ee isaa gaafattu filadhuutii irra deebi’ii gaafadhu.`,
    );
  }
  if (topic === "growth") {
    if (period !== "day" || day !== 0) return unsupported;
    const target = intent.requestedStage ?? stage;
    if (!target) return t(
      "Select a growth stage below using what you see in the field. The weather can’t tell me your crop’s stage.",
      "በእርሻዎ ላይ የሚያዩትን የዕድገት ደረጃ ከታች ይምረጡ። ከአየር ሁኔታ ብቻ ደረጃውን ማወቅ አይቻልም።",
      "Waan dirree irratti argitan irraa sadarkaa guddinaa armaan gadii filadhaa. Haala qilleensaa qofaan sadarkaa beekuun hin danda’amu.",
    );
    return [
      cropNames[crop][language] + " · " + stageLabel(target, language) + ".",
      stageMarker(crop, target, language), stageCheck(crop, target, language),
    ].join(" ");
  }
  if (topic === "unknown") return t("I can help with rain, temperature, soil or planting. Try asking about tomorrow’s rain.",
    "ስለ ዝናብ፣ ሙቀት፣ አፈር ወይም ዘር ይጠይቁ።", "Waa’ee roobaa, ho’aa, biyyee ykn facaasa gaafadhaa.");

  const { daily } = facts;
  const row = daily[day];
  if (!row) return unsupported;
  const label = day === 0 ? t("Today", "ዛሬ", "Har’a") : day === 1 ? t("Tomorrow", "ነገ", "Boru") : "";
  const when = [label, row.date].filter(Boolean).join(" · ");
  if (topic === "planting") {
    if (period === "past7") return unsupported;
    const check = stage ? stageCheck(crop, stage, language) : fieldCheck(crop, language);
    if (stage && stage !== "planning") return [alreadySown(language), check].join(" ");
    const prompt = datePrompt(dates, language);
    const range = [cropNames[crop][language], dates.start, "–", dates.end].join(" ");
    if (period === "day") {
      const inRange = !prompt && row.date >= dates.start && row.date <= dates.end;
      const status = prompt || (inRange
        ? t("Within your dates.", "በመረጡት ጊዜ ውስጥ ነው።", "Guyyoota filattan keessa jira.")
        : t("Outside your dates.", "ከመረጡት ጊዜ ውጭ ነው።", "Guyyoota filattan keessaa ala jira."));
      const rain = precipitation([row], 1)?.total;
      const amount = rain == null ? missing : t(`${rain} mm of precipitation forecast.`,
        `${rain} ሚ.ሜ ዝናብ ይጠበቃል።`, `Roobni ${rain} mm ni eegama.`);
      return [!prompt && range, when, status, (inRange || prompt) && amount,
        check, readinessNote(language)].filter(Boolean).join(" ");
    }
    if (prompt) return [prompt, check, readinessNote(language)].join(" ");
    const forecast = compareWindow(dates, daily.slice(0, period === "next7" ? 7 : 16));
    if (!forecast) return unsupported;
    const heading = period === "next7" ? t("Next 7 days", "የሚቀጥሉት 7 ቀናት", "Guyyoota 7 dhufan") :
      t("Next 16 days", "የሚቀጥሉት 16 ቀናት", "Guyyoota 16 dhufan");
    return [range, windowStatus(forecast.status, language), heading, windowForecast(forecast, language),
      check, readinessNote(language)].join(" · ");
  }
  if (topic === "soil") {
    if (period !== "day" || day !== 0) return unsupported;
    const moisture = facts.todaySoilMoisturePct;
    const { soilPh: ph, soilClayPct: clay, soilSandPct: sand } = facts;
    const source = facts.soilSource === "isdasoil" ? "iSDAsoil" : "SoilGrids";
    const depth = source === "iSDAsoil" ? 20 : 5;
    const profile = ph == null && clay == null && sand == null
      ? t("No soil profile available yet. Check the Soil section.",
          "የአፈር መረጃው ገና አልተገኘም። የአፈር ክፍሉን ይመልከቱ።",
          "Ragaan biyyee ammaaf hin jiru. Kutaa biyyee ilaali.")
      : [
          t(`${source} estimates for the top ${depth} cm.`, `የላይኛው ${depth} ሴ.ሜ የ${source} ግምት።`,
            `Tilmaama ${source} biyyee gubbaa ${depth} cm.`),
          ph == null ? t("pH unavailable.", "የpH መረጃ የለም።", "Ragaan pH hin jiru.") : `pH ${ph.toFixed(1)}.`,
          clay == null ? t("Clay unavailable.", "የሸክላ መረጃ የለም።", "Ragaan suphee hin jiru.")
            : t(`Clay ${clay}%.`, `ሸክላ ${clay}%።`, `Suphee ${clay}%.`),
          sand == null ? t("Sand unavailable.", "የአሸዋ መረጃ የለም።", "Ragaan cirrachaa hin jiru.")
            : t(`Sand ${sand}%.`, `አሸዋ ${sand}%።`, `Cirracha ${sand}%.`),
        ].join(" ");
    return [
      moisture == null ? t("Moisture unavailable.", "የእርጥበት መረጃ የለም።", "Ragaan jiidhinaa hin jiru.") :
        t(`Estimated soil moisture today at 3–9 cm is ${moisture}% by volume.`,
          `ዛሬ ከ3–9 ሴ.ሜ ጥልቀት የአፈር እርጥበት በመጠን ${moisture}% ይገመታል።`,
          `Jiidhinni biyyee har’aa gad fageenya 3–9 cm irratti qabee dhaan ${moisture}% tilmaamama.`),
      profile,
    ].join(" ");
  }
  if (topic === "nextRain" || topic === "drySpell") {
    if (period !== "next16" && period !== "next7") return unsupported;
    const window = daily.slice(0, period === "next7" ? 7 : 16);
    if (topic === "nextRain") {
      for (const date of window) {
        if (date.rainMm == null) return missing;
        if (date.rainMm > 0) return t(
          `The first forecast rain is ${date.rainMm} mm on ${date.date}.`,
          `የመጀመሪያው የዝናብ ትንበያ ${date.date} ላይ ${date.rainMm} ሚ.ሜ ነው።`,
          `Roobni jalqabaa guyyaa ${date.date} irratti ${date.rainMm} mm ta’a jedhamee tilmaamama.`);
      }
      return t("No rain forecast in this period.", "በዚህ ጊዜ ዝናብ አይጠበቅም።", "Yeroo kana keessa roobni hin eegamu.");
    }
    if (period !== "next16") return unsupported;
    const n = facts.longestDryRunDays;
    return n == null ? missing : t(`Over the next 16 days, the longest stretch below 1 mm per day is ${n} ${n === 1 ? "day" : "days"}.`,
      `በሚቀጥሉት 16 ቀናት ከ1 ሚ.ሜ በታች ዝናብ የሚጠበቅባቸው ረጅሙ ተከታታይ ቀናት ብዛት ${n} ነው።`,
      `Guyyoota 16 dhufanitti roobni guyyaatti 1 mm gadi ta’ee kan turu yeroo dheeraan guyyoota ${n}.`);
  }
  const parts: string[] = [];
  if (period !== "day") {
    if (topic === "temperature") return unsupported;
    const week = daily.slice(0, 7);
    const total = period === "past7" ? facts.rain7DaysMm :
      period === "next16" ? facts.rainNext16Mm :
      precipitation(week, 7)?.total ?? null;
    const heading = period === "past7" ? t("Previous 7 days", "ያለፉት 7 ቀናት", "Guyyoota 7 darban") :
      period === "next7" ? t("Next 7 days", "የሚቀጥሉት 7 ቀናት", "Guyyoota 7 dhufan") :
      t("Next 16 days", "የሚቀጥሉት 16 ቀናት", "Guyyoota 16 dhufan");
    parts.push(heading + " · " + (total == null ? missing :
      t(`${total} mm of precipitation.`, `${total} ሚ.ሜ ዝናብ።`, `Rooba ${total} mm.`)));
  } else {
    parts.push(when + " ·");
    if (topic !== "temperature") {
      if (row.rainMm != null) parts.push(t(
        `${row.rainMm} mm of precipitation forecast.`, `${row.rainMm} ሚ.ሜ ዝናብ ይጠበቃል።`, `Roobni ${row.rainMm} mm ni eegama.`));
      else parts.push(t("Rainfall amount unavailable.", "የዝናብ መጠን አይታወቅም።", "Hangi roobaa hin beekamu."));
      if (row.rainProb != null) parts.push(t(`Peak hourly chance of rain is ${row.rainProb}%.`,
        `ከፍተኛው የአንድ ሰዓት የዝናብ ዕድል ${row.rainProb}% ነው።`,
        `Carraan roobaa sa’aatii tokko keessatti ol’aanaan ${row.rainProb}%.`));
    }
    if (topic === "temperature" || topic === "weather") {
      if (row.tMax != null) parts.push(t(`High ${row.tMax}°C.`, `ከፍተኛ ${row.tMax}°C።`, `Ol’aanaa ${row.tMax}°C.`));
      if (row.tMin != null) parts.push(t(`Low ${row.tMin}°C.`, `ዝቅተኛ ${row.tMin}°C።`, `Gadi aanaa ${row.tMin}°C.`));
      if (row.tMax == null && row.tMin == null) parts.push(missing);
    }
  }
  if (topic === "irrigation") parts.push(stage ? stageCheck(crop, stage, language) : fieldCheck(crop, language),
    t("Confirm timing with a local development agent. A forecast alone cannot determine it.",
      "ጊዜውን ከአካባቢዎ ልማት ሠራተኛ ጋር ያረጋግጡ። ትንበያ ብቻ በቂ አይደለም።",
      "Yeroo isaa ogeessa misooma naannoo keessanii waliin mirkaneessaa. Tilmaamni qofti gahaa miti."));
  return parts.join(" ");
}
