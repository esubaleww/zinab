import { cropNames, crops, weekdays, type Crop } from "../language";
import type { Stage } from "../agronomy/stages";

export const topics = [
  "rain", "temperature", "weather", "soil", "planting", "irrigation", "growth", "drySpell", "nextRain", "unknown",
] as const;
export type Topic = (typeof topics)[number];

export type Intent = {
  topic: Topic;
  period: "day" | "past7" | "next7" | "next16" | "unsupported";
  day: number;
  mentionedCrops?: Crop[];
  requestedStage?: Stage;
};

const stageWords: [Stage, RegExp][] = [
  ["planning", /before sowing|before planting|ከመዝራት በፊት|facaasuu dura/iu],
  ["emergence", /emergence|seedlings?|first shoots?|ብቅለት|ቡቃያ|biqil/iu],
  ["vegetative", /leaf growth|vegetative|tillering|የቅጠል ዕድገት|guddina baalaa/iu],
  ["flowering", /flowering|tasseling|silking|አበባ|daraar/iu],
  ["grainFill", /grain[ -]fill|ፍሬ መሙላት|firii guut/iu],
  ["maturity", /maturity|ripening|መድረስ|bilchaach/iu],
];

function namedStage(q: string) {
  const matches = stageWords.filter(([, pattern]) => pattern.test(q));
  return matches.length === 1 ? matches[0][0] : undefined;
}

const offsets = [
  [2, /day after tomorrow|ከነገ ወዲያ|iftaan/iu],
  [1, /\btomorrow\b|ነገ(?!ር)|\bboru+\b/iu],
  [0, /today|ዛሬ|har[’']?a/iu],
] as const;

function periodOf(q: string, dates: string[]): Omit<Intent,"topic"> | null {
  const unsupported = { period: "unsupported", day: 0 } as const;
  // Daily readings do not support a promise about a particular hour.
  if (/\b(tonight|hourly|morning|noon|afternoon|evening|night|yesterday|ago|last year|last month)\b|ሰዓት|ማታ|ትናንት|ጠዋት|galgala|ganama|kaleessa/iu.test(q))
    return unsupported;
  if (/\b(today|tomorrow)\b.*\b(and|or)\b.*\b(today|tomorrow)\b/i.test(q)) return unsupported;
  const date = q.match(/\b\d{4}-\d\d-\d\d\b/g);
  if (date) {
    const day = dates.indexOf(date[0]);
    return date.length === 1 && day >= 0 ? { period: "day", day } : unsupported;
  }
  const relative = offsets.find(([, pattern]) => pattern.test(q));
  if (relative) return { period: "day", day: relative[0] };
  if (/(?:last|past) (?:seven days|7 days)|ባለፉት 7|guyyoota 7 darban/i.test(q))
    return { period: "past7", day: 0 };
  if (/\b(?:last|past|previous)\b|ባለፉት|darbe/i.test(q)) return unsupported;
  if (/\b16 (?:days|ቀናት)|guyyoota 16\b/i.test(q)) return { period: "next16", day: 0 };
  if (/this week|next (?:7|seven) days|በዚህ ሳምንት|በሚቀጥሉት 7|torban kana/i.test(q))
    return { period: "next7", day: 0 };

  const words = q.replace(/እሁድ/g,"እሑድ").replace(/አርብ/g,"ዓርብ")
    .replace(/ሀሙስ/g,"ሐሙስ").replace(/ረቡእ/g,"ረቡዕ").split(/[^\p{L}]+/u);
  const namedDays = Object.values(weekdays).flatMap(names =>
    names.flatMap((name, index) => words.includes(name.toLowerCase()) ? [index] : []));
  if (namedDays.length > 0) {
    if (namedDays.length > 1 || /\bnext\b|የሚቀጥለው|dhufu/i.test(q)) return unsupported;
    const day = dates.findIndex(date => new Date(date).getUTCDay() === namedDays[0]);
    return day < 0 ? unsupported : { period: "day", day };
  }
  if (/\d|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\b(?:hours|days|january|february|march|april|may|june|july|august|september|october|november|december)\b|ወር|ሳምንት|torban|ji[’']?a/iu.test(q))
    return unsupported;
  return null;
}

// Providers can choose a topic but cannot supply a forecast, a date, or prose.
export function localTopic(q: string): Topic {
  if (/growth stage|crop stage|what stage|stage of growth|የ?[ዕእ]ድገት ደረጃ|sadarkaa guddina/iu.test(q)) return "growth";
  if (/irrigat|መስኖ|jallisi/iu.test(q)) return "irrigation";
  if (namedStage(q) && !/rain|temperature|moisture|ዝናብ|እርጥበት|roob|jiidhina/iu.test(q)) return "growth";
  if (/\b(?:plant|sow|seed)(?:ing|ed)?\b|ዘር|መዝራት|መዝሪያ|ልዝራ|ተከል|facaas|dhaab/iu.test(q)) return "planting";
  if (/dry (spell|run|days)|ድርቅ|ደረቅ|bona|gogaa/i.test(q)) return "drySpell";
  if (/next rain|when (will it )?rain|መቼ.*ዝናብ|ዝናብ.*መቼ|yoom.*roob|roob.*yoom/i.test(q)) return "nextRain";
  if (/soil|moisture|\b(?:ph|clay|sand)\b|አፈር|እርጥበት|ሸክላ|አሸዋ|biyyee|jiidhina|suphee|cirracha/i.test(q)) return "soil";
  const rain = /\brain(?:s|fall|ing|y)?\b|precipitation|shower|ዝናብ|ይዘንብ|roob/i.test(q);
  const temp = /temperature|how (hot|cold|warm)|ሙቀት|ho.a/i.test(q);
  if (temp && rain) return "weather";
  if (temp) return "temperature";
  if (rain) return "rain";
  if (/weather|forecast|አየር|ትንበያ|haala qilleensaa|haalli qilleensaa|\btilmaama\b/iu.test(q)) return "weather";
  return "unknown";
}

export function interpret(question: string, dates: string[], suggested?: Topic): Intent {
  const q = question.trim().toLowerCase();
  let topic = localTopic(q);
  if (topic === "unknown" && suggested && topics.includes(suggested)) topic = suggested;
  const time = periodOf(q, dates);
  const mentionedCrops = crops.filter(crop =>
    Object.values(cropNames[crop]).some(name => q.includes(name.toLowerCase()))
  );
  const requestedStage = topic === "growth" ? namedStage(q) : undefined;
  if (time) return { topic, ...time, mentionedCrops, requestedStage };
  return {
    topic, day: 0, mentionedCrops, requestedStage,
    period: topic === "drySpell" || topic === "nextRain" || topic === "planting" ? "next16" : "day",
  };
}
