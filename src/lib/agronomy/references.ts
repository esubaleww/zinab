import type { Crop, Language } from "../language";

export type ReferenceCalendar = {
  id: string;
  label: Record<Language, string>;
  note: Record<Language, string>;
  url: string;
  ranges: Partial<Record<Crop, readonly [string, string]>>;
};

// Gregorian MM-DD endpoints describe published local practices only.
export const referenceCalendars: readonly ReferenceCalendar[] = [
  {
    id: "mayese-one",
    label: {
      en: "Mayese One, Amhara · Rain-fed Meher",
      am: "ማይሴ አንድ፣ አማራ · በመኸር ዝናብ የሚለማ እርሻ",
      om: "Maayesee Tokko, Amaaraa · Qonna roobaa yeroo Maharaa",
    },
    note: {
      en: "The 2016 survey covered only kebeles 034 and 035 in Mehal Sayent, South Wollo.",
      am: "እ.ኤ.አ. በ2016 የተደረገው ጥናት በደቡብ ወሎ፣ መሀል ሳይንት ወረዳ ቀበሌዎች 034 እና 035 ላይ ብቻ ያተኮረ ነው።",
      om: "Qorannoon bara 2016 A.L.A. gandoota 034 fi 035 aanaa Mahala Saayint, Walloo Kibbaa qofa hammate.",
    },
    // Table 12, printed page 16, lists Meher separately from irrigated crops.
    url: "https://www.amhpasidp.gov.et/uploads/Mayese%201%20diversion%20weir%20agronomy%20report.pdf#page=25",
    ranges: {
      Teff: ["07-10", "07-30"],
      Maize: ["07-10", "07-30"],
      Wheat: ["07-10", "07-30"],
      Sorghum: ["04-10", "04-30"],
      Barley: ["07-10", "07-30"],
    },
  },
  {
    id: "abaala",
    label: {
      en: "Aba’ala, Afar · Flood-based farming",
      am: "አብዓላ፣ አፋር · የጎርፍ ውሃ እርሻ",
      om: "Aba’aalaa, Affaar · Qonna bishaan lolaa",
    },
    note: {
      en: "This example applies only to fields supplied by floodwater in Aba’ala. Timing depends on when floods arrive.",
      am: "ይህ ምሳሌ በአብዓላ በጎርፍ ውሃ ለሚለሙ ማሳዎች ብቻ ነው። የዘር ጊዜው ጎርፉ በሚደርስበት ጊዜ ይወሰናል።",
      om: "Fakkeenyi kun lafa Aba’aalaa bishaan lolaatiin misoomu qofa ilaallata. Yeroon facaasaa yeroo lolaan itti dhufu irratti hundaa’a.",
    },
    // Ministry of Agriculture flood-farming guide, item 6. No wheat dates.
    url: "https://www.moa.gov.et/wp-content/uploads/2024/11/202308_Flood-based-Farming-TTLM-for-Community_2-pages-compressed-1.pdf#page=51",
    ranges: {
      Teff: ["07-10", "07-30"],
      Maize: ["05-10", "06-15"],
      Sorghum: ["04-01", "05-10"],
      Barley: ["07-10", "07-30"],
    },
  },
] as const;
