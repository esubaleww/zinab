import { stageCheck, type Stage } from "../agronomy/stages";
import { ethiopianDay, spokenClock } from "../ethiopianTime";
import type { ComputedFacts } from "../facts";
import { cropNames, translator, type Crop, type Language } from "../language";
import { fieldCheck } from "./crops";

export function withEthiopianDates(text: string, language: Language) {
  return text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, day => ethiopianDay(day, language));
}

// Keep the original measurements and day keys in the planner and question parser.
export function forListening(text: string, language: Language) {
  const t = translator(language);
  return withEthiopianDates(text, language)
    .replaceAll("E.C.", "on the Ethiopian calendar.")
    .replaceAll("ዓ.ም.", "ዓመተ ምሕረት።")
    .replaceAll("A.L.I.", "akka lakkoofsa Itoophiyaatti.")
    .replace(/(\d)\s*(?:mm\b|ሚ\.ሜ)/gu, "$1 " + t("millimetres", "ሚሊ ሜትር", "milimeetira"))
    .replace(/(\d)\s*(?:cm\b|ሴ\.ሜ)/gu, "$1 " + t("centimetres", "ሴንቲ ሜትር", "seentimeetira"))
    .replaceAll("°C", t(" degrees Celsius", " ዲግሪ ሴልሺየስ", " digrii Seelshiyasii"))
    .replaceAll("%", t(" percent", " በመቶ", " dhibbeentaa"))
    .replaceAll(" · ", ", ")
    .replace(/([.።]), /g, "$1 ")
    .replaceAll(" – ", t(" to ", " እስከ ", " hanga "));
}

type Context = {
  facts: ComputedFacts;
  language: Language;
  place: string;
  fetchedAt: string;
  crop: Crop;
  stage: Stage | null;
};

function updateTime(fetchedAt: string, language: Language) {
  const clock = spokenClock(fetchedAt, language);
  return translator(language)(
    `Forecast retrieved at ${clock}, Ethiopian time.`,
    `ትንበያው በኢትዮጵያ አቆጣጠር ${clock} ላይ ተገኝቷል።`,
    `Tilmaamni kun sa’aatii Itoophiyaatiin ${clock} argame.`,
  );
}

export function briefingParagraphs({ facts, language, place, fetchedAt, crop, stage }: Context) {
  const t = translator(language);
  const [today, tomorrow] = facts.daily;
  const day = ethiopianDay(today.date, language);
  const introduction = [
    t(`Weather for ${place} today, ${day}`, `የ${place} የዛሬ የአየር ሁኔታ፣ ${day}`, `Haala qilleensaa ${place} har’aa, ${day}`),
    updateTime(fetchedAt, language),
  ];
  const parts: string[] = [];
  const { tMax, tMin, rainMm, rainProb } = today;
  if (tMax != null) parts.push(t(`The forecast high is ${tMax}°C.`, `ከፍተኛው ሙቀት ${tMax}°C ይሆናል።`, `Ho’i ol’aanaan ${tMax}°C ta’a jedhamee eegama.`));
  if (tMin != null) parts.push(t(`The low is ${tMin}°C.`, `ዝቅተኛው ሙቀት ${tMin}°C ይሆናል።`, `Ho’i gadi aanaan ${tMin}°C ta’a.`));
  if (tMin == null && tMax == null) parts.push(t("Temperature is unavailable.", "የሙቀት መረጃ አልተገኘም።", "Ragaan ho’aa hin jiru."));
  parts.push(rainMm == null
    ? t("Today’s rainfall estimate is unavailable.", "የዛሬ የዝናብ መጠን አይታወቅም።", "Hangi rooba har’aa hin beekamu.")
    : t(`Today’s forecast is ${rainMm} mm of rain.`, `ዛሬ ${rainMm} ሚ.ሜ ዝናብ ይጠበቃል።`, `Har’a roobni ${rainMm} mm ni eegama.`));
  if (rainProb != null) parts.push(t(`The highest hourly chance of rain is ${rainProb}%.`,
    `በአንድ ሰዓት ውስጥ ከፍተኛው የዝናብ ዕድል ${rainProb}% ነው።`, `Carraan roobaa sa’aatii tokko keessatti ol’aanaan ${rainProb}% dha.`));
  parts.push(tomorrow?.rainMm == null
    ? t("Tomorrow’s rainfall estimate is unavailable.", "የነገ የዝናብ መጠን አይታወቅም።", "Hangi rooba boruu hin beekamu.")
    : t(`Tomorrow, ${tomorrow.rainMm} mm of rain is forecast.`, `ነገ ${tomorrow.rainMm} ሚ.ሜ ዝናብ ይጠበቃል።`, `Boru roobni ${tomorrow.rainMm} mm ni eegama.`));
  const moisture = facts.todaySoilMoisturePct;
  const soil = moisture == null
    ? t("Soil moisture is unavailable.", "የአፈር እርጥበት መረጃ አልተገኘም።", "Ragaan jiidhina biyyee hin jiru.")
    : t(`Estimated soil moisture at a depth of 3 to 9 cm is ${moisture}% by volume.`,
        `ከ3 እስከ 9 ሴ.ሜ ጥልቀት የአፈር እርጥበት በመጠን ${moisture}% ይገመታል።`,
        `Jiidhinni biyyee gad fageenya 3 hanga 9 cm irratti qabee dhaan ${moisture}% tilmaamama.`);
  const check = cropNames[crop][language] + " · " + (stage ? stageCheck(crop, stage, language) : fieldCheck(crop, language));
  return [introduction.join(" "), parts.join(" "), soil, check];
}

export function dailyBriefing(context: Context) {
  return briefingParagraphs(context).join(" ");
}

export function spokenReply(answer: string, language: Language, fetchedAt: string) {
  const spoken = forListening(answer, language);
  if (!/\b\d{4}-\d{2}-\d{2}\b/.test(answer)) return spoken;
  const dated = updateTime(fetchedAt, language) + " " + spoken;
  return dated.length <= 1000 ? dated : spoken;
}
