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
