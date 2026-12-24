export const languages = ["en", "am", "om"] as const;
export type Language = (typeof languages)[number];
export const languageNames = { en: "English", am: "አማርኛ", om: "Afaan Oromo" };

export const crops = ["Teff", "Maize", "Wheat", "Sorghum", "Barley"] as const;
export type Crop = (typeof crops)[number];
export const cropNames: Record<Crop, Record<Language, string>> = {
  Teff: { en: "Teff", am: "ጤፍ", om: "Xaafii" },
  Maize: { en: "Maize", am: "በቆሎ", om: "Boqqolloo" },
  Wheat: { en: "Wheat", am: "ስንዴ", om: "Qamadii" },
  Sorghum: { en: "Sorghum", am: "ማሽላ", om: "Bisingaa" },
  Barley: { en: "Barley", am: "ገብስ", om: "Garbuu" },
};

export function translator(language: Language) {
  return (en: string, am: string, om: string) => ({ en, am, om })[language];
}

export const weekdays = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  am: ["እሑድ", "ሰኞ", "ማክሰኞ", "ረቡዕ", "ሐሙስ", "ዓርብ", "ቅዳሜ"],
  om: ["Dilbata", "Wiixata", "Kibxata", "Roobii", "Kamisa", "Jimaata", "Sanbata"],
};

// Some mobile browsers silently format Afaan Oromo dates in English.
const monthsOm = [
  "Amajjii", "Guraandhala", "Bitootessa", "Eebila", "Caamsaa", "Waxabajjii",
  "Adoolessa", "Hagayya", "Fulbaana", "Onkoloolessa", "Sadaasa", "Mudde",
];

export function forecastDate(isoDate: string, language: Language, short = false) {
  const date = new Date(isoDate);
  if (language === "om") {
    const day = weekdays.om[date.getUTCDay()];
    const month = monthsOm[date.getUTCMonth()];
    return short ? `${day.slice(0, 3)}, ${date.getUTCDate()} ${month.slice(0, 3)}` :
      `${day}, ${month} ${date.getUTCDate()}`;
  }
  const length = short ? "short" : "long";
  return date.toLocaleDateString(language, {
    timeZone: "UTC", calendar: "gregory", weekday: length, month: length, day: "numeric",
  });
}
