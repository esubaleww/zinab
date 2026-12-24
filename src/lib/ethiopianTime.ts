import { translator, weekdays, type Language } from "./language";

const timeZone = "Africa/Addis_Ababa";
const calendar = new Intl.DateTimeFormat("en", {
  timeZone, calendar: "ethiopic", numberingSystem: "latn",
  year: "numeric", month: "numeric", day: "numeric",
});
const clock = new Intl.DateTimeFormat("en", {
  timeZone, numberingSystem: "latn", hourCycle: "h23", hour: "2-digit", minute: "2-digit",
});

// Use Intl for the calendar math only. Oromo month names vary across ICU builds,
// and the default era abbreviation "AM" is easily mistaken for a time of day.
const months = {
  en: ["Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit", "Megabit",
    "Miazia", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"],
  am: ["መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ", "ጥር", "የካቲት", "መጋቢት",
    "ሚያዝያ", "ግንቦት", "ሰኔ", "ሐምሌ", "ነሐሴ", "ጳጉሜን"],
  om: ["Fulbaana", "Onkoloolessa", "Sadaasa", "Mudde", "Amajjii", "Guraandhala", "Bitootessa",
    "Eebila", "Caamsaa", "Waxabajjii", "Adoolessa", "Hagayya", "Qaammee"],
};

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return Number(parts.find(p => p.type === type)?.value);
}

// The forecast supplies an Ethiopian local Gregorian day, not a device-local instant.
export function ethiopianDay(isoDay: string, language: Language, short = false): string {
  const date = new Date(isoDay + "T00:00:00Z");
  const unavailable = translator(language)("Date unavailable", "ቀን አልተገኘም", "Guyyaan hin argamne");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== isoDay ||
      calendar.resolvedOptions().calendar !== "ethiopic") return unavailable;
  const parts = calendar.formatToParts(date);
  const month = months[language][part(parts, "month") - 1];
  const day = part(parts, "day");
  const year = part(parts, "year");
  if (!month || !day || !year) return unavailable;
  if (short) return `${month} ${day}`;
  const weekday = weekdays[language][date.getUTCDay()];
  return translator(language)(
    `${weekday}, ${month} ${day}, ${year} E.C.`,
    `${weekday}፣ ${month} ${day} ቀን ${year} ዓ.ም.`,
    `${weekday}, ${month} ${day}, ${year} A.L.I.`,
  );
}

function localClock(timestamp: string, language: Language) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime()) || !/(?:Z|[+-]\d\d:\d\d)$/i.test(timestamp)) return null;
  const parts = clock.formatToParts(date);
  const eat = part(parts, "hour");
  const minute = part(parts, "minute");
  const t = translator(language);
  const period = eat === 0 && !minute ? t("at midnight", "እኩለ ሌሊት", "Halkan walakkaa")
    : eat === 12 && !minute ? t("at noon", "እኩለ ቀን", "Waaree")
    : eat < 6 || eat >= 22 ? t("at night", "ሌሊት", "Halkan")
    : eat < 12 ? t("in the morning", "ጠዋት", "Ganama")
    : eat < 18 ? t("in the afternoon", "ከሰዓት በኋላ", "Waaree booda")
    : t("in the evening", "ምሽት", "Galgala");
  // Both six o'clock boundaries in East Africa Time are twelve locally.
  return { hour: (eat + 6) % 12 || 12, minute, period };
}

function unavailableTime(language: Language) {
  return translator(language)("Time unavailable", "ሰዓት አልተገኘም", "Sa’aatiin hin argamne");
}

export function ethiopianClock(timestamp: string, language: Language): string {
  const local = localClock(timestamp, language);
  if (!local) return unavailableTime(language);
  const { hour, minute, period } = local;
  const time = `${hour}:${String(minute).padStart(2, "0")}`;
  return language === "en" ? `${time} ${period}` : `${period} ${time}`;
}

const units = {
  en: ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"],
  am: ["", "አንድ", "ሁለት", "ሦስት", "አራት", "አምስት", "ስድስት", "ሰባት", "ስምንት", "ዘጠኝ", "አሥር"],
  om: ["", "tokko", "lama", "sadii", "afur", "shan", "ja’a", "torba", "saddeet", "sagal", "kudhan"],
};
const tens = {
  en: ["", "", "twenty", "thirty", "forty", "fifty"],
  am: ["", "አሥራ", "ሃያ", "ሠላሳ", "አርባ", "ሃምሳ"],
  om: ["", "kudha", "digdama", "soddoma", "afurtama", "shantama"],
};

function numberWord(n: number, language: Language) {
  if (n < units[language].length) return units[language][n];
  const ten = tens[language][Math.floor(n / 10)];
  const unit = units[language][n % 10];
  if (!unit) return ten;
  if (language === "en") return ten + "-" + unit;
  if (language === "om" && n > 20) return ten.slice(0, -1) + "ii " + unit;
  return ten + " " + unit;
}

const joinedHours = ["", "tokkoo", "lamaa", "sadii", "afurii", "shanii", "ja’aa",
  "torbaa", "saddeetii", "sagalii", "kudhanii", "kudha tokkoo", "kudha lamaa"];

export function spokenClock(timestamp: string, language: Language): string {
  const local = localClock(timestamp, language);
  if (!local) return unavailableTime(language);
  const { hour, minute, period } = local;
  const h = numberWord(hour, language);
  const m = numberWord(minute, language);
  if (language === "am") return `${period} ${h} ሰዓት` + (minute ? ` ከ${m} ደቂቃ` : "");
  if (language === "om") {
    const time = minute ? `${joinedHours[hour]} fi daqiiqaa ${m}` : h;
    return `${period.toLowerCase()} sa’aatii ${time}`;
  }
  if (!minute) return `${h} o’clock ${period}`;
  if (minute <= 30) return `${m} ${minute === 1 ? "minute" : "minutes"} past ${h} ${period}`;
  return `${h} ${m} ${period}`;
}
