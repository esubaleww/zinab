import { translator, type Language } from "../language";
import { spokenReply, withEthiopianDates } from "./briefing";
import type { Topic } from "./intent";

// The button text is also the question. It follows the same local parser as typing.
export function quickQuestions(language: Language) {
  const t = translator(language);
  return [
    { icon: "rain", text: t("Rain tomorrow?", "ነገ ዝናብ ይኖራል?", "Boru roobni jiraa?") },
    { icon: "droplet", text: t("Soil moisture?", "የአፈር እርጥበት?", "Jiidhina biyyee?") },
    { icon: "sprout", text: t("Should I plant?", "ልዝራ?", "Nan facaasa?") },
    { icon: "wheat", text: t("Growth stage?", "የዕድገት ደረጃ?", "Sadarkaa guddinaa?") },
  ] as const;
}

export function prepareReply(paragraphs: string[], topic: Topic, language: Language, fetchedAt: string) {
  return {
    // Keep the farmer's planting dates comparable to the Gregorian date inputs.
    paragraphs: topic === "planting" ? paragraphs : paragraphs.map(text => withEthiopianDates(text, language)),
    spoken: spokenReply(paragraphs.join(" "), language, fetchedAt),
  };
}
