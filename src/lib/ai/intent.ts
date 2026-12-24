export const topics = [
  "rain", "temperature", "weather", "soil", "planting", "drySpell", "nextRain", "unknown",
] as const;
export type Topic = (typeof topics)[number];

export type Intent = {
  topic: Topic;
  period: "day" | "past7" | "next7" | "next16" | "unsupported";
  day: number;
};

const offsets = [
  [2, /day after tomorrow|ከነገ ወዲያ|iftaan/iu],
  [1, /tomorrow|ነገ|boru+/iu],
  [0, /today|ዛሬ|har[’']?a/iu],
] as const;

function periodOf(q: string, dates: string[]): Omit<Intent,"topic"> | null {
  const unsupported = { period: "unsupported", day: 0 } as const;
  const date = q.match(/\b\d{4}-\d\d-\d\d\b/g);
  if (date) {
    const day = dates.indexOf(date[0]);
    return date.length === 1 && day >= 0 ? { period: "day", day } : unsupported;
  }
  const relative = offsets.find(([, pattern]) => pattern.test(q));
  if (relative) return { period: "day", day: relative[0] };
  if (/last (?:week|seven days|7 days)|past (?:week|seven days|7 days)|ባለፉት 7|torban darbe/i.test(q))
    return { period: "past7", day: 0 };
  if (/16 (?:days|ቀናት)|guyyoota 16/i.test(q)) return { period: "next16", day: 0 };
  if (/this week|next (?:7|seven) days|በዚህ ሳምንት|በሚቀጥሉት 7|torban kana/i.test(q))
    return { period: "next7", day: 0 };

  const weekday = q.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
  if (weekday && !/\bnext\b/i.test(q)) {
    const day = dates.findIndex(date => new Intl.DateTimeFormat("en", {
      timeZone: "UTC", weekday: "long",
    }).format(new Date(date)).toLowerCase() === weekday[0].toLowerCase());
    return day < 0 ? unsupported : { period: "day", day };
  }
  if (/\d|yesterday|last|week|month|year|ago|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tonight|morning|afternoon|evening|ትናንት|ወር|ሳምንት|kaleessa|torban|ji.a/iu.test(q))
    return unsupported;
  return null;
}

// Providers can choose a topic but cannot supply a forecast, a date, or prose.
export function localTopic(q: string): Topic {
  if (/plant|sow|seed|irrigat|ዘር|መዝራት|ልዝራ|ተከል|መስኖ|facaas|dhaab|jallisi/i.test(q)) return "planting";
  if (/dry (spell|run|days)|ድርቅ|ደረቅ|bona|gogaa/i.test(q)) return "drySpell";
  if (/next rain|when (will it )?rain|መቼ.*ዝናብ|ዝናብ.*መቼ|yoom.*roob|roob.*yoom/i.test(q)) return "nextRain";
  if (/soil|moisture|\bph\b|አፈር|እርጥበት|biyyee|jiidhina/i.test(q)) return "soil";
  const rain = /rain|precipitation|shower|ዝናብ|ይዘንብ|roob/i.test(q);
  const temp = /temperature|how (hot|cold|warm)|ሙቀት|ho.a/i.test(q);
  if (temp && rain) return "weather";
  if (temp) return "temperature";
  if (rain) return "rain";
  if (/weather|forecast|አየር|ትንበያ|haala qilleensaa/i.test(q)) return "weather";
  return "unknown";
}

export function interpret(question: string, dates: string[], suggested?: Topic): Intent {
  const q = question.trim().toLowerCase();
  let topic = localTopic(q);
  if (topic === "unknown" && suggested && topics.includes(suggested)) topic = suggested;
  const time = periodOf(q, dates);
  if (time) return { topic, ...time };
  return {
    topic, day: 0,
    period: topic === "drySpell" || topic === "nextRain" ? "next16" : "day",
  };
}
