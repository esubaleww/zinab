import { precipitation, type ComputedFacts } from "../facts";
import { translator, type Language } from "../language";

export type PlantingWindow = { start: string; end: string };
export const emptyWindow: PlantingWindow = { start: "", end: "" };

export type WindowComparison = {
  status: "before" | "inside" | "after";
  overlap: { start: string; end: string; days: number; rainMm: number | null } | null;
};

function validDay(value: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function windowIssue({ start, end }: PlantingWindow) {
  if (!start && !end) return "empty";
  if (!start || !end) return "incomplete";
  if (!validDay(start) || !validDay(end)) return "invalid";
  return start > end ? "reversed" : null;
}

// Forecast rows are dated in Ethiopia. Intersect calendar dates directly so
// neither a browser's time zone nor a change of year can shift a boundary.
export function compareWindow(
  window: PlantingWindow,
  daily: ComputedFacts["daily"],
): WindowComparison | null {
  if (windowIssue(window) || !daily.length) return null;
  const today = daily[0].date;
  const last = daily[daily.length - 1].date;
  if (!validDay(today) || !validDay(last) || last < today) return null;
  const status = today < window.start ? "before" : today > window.end ? "after" : "inside";
  const start = window.start > today ? window.start : today;
  const end = window.end < last ? window.end : last;
  if (start > end) return { status, overlap: null };
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
  const rows = daily.filter(d => d.date >= start && d.date <= end);
  const complete = new Set(rows.map(d => d.date)).size === days && rows.every(d => validDay(d.date));
  const rainMm = complete ? precipitation(rows, days)?.total ?? null : null;
  return { status, overlap: { start, end, days, rainMm } };
}

export function windowStatus(status: WindowComparison["status"], language: Language) {
  const t = translator(language);
  switch (status) {
    case "before": return t("Your window is ahead", "የመዝሪያ ጊዜዎ ገና አልደረሰም", "Yeroon facaasaa keessan hin geenye");
    case "inside": return t("Today falls within your dates", "ዛሬ በመረጡት ጊዜ ውስጥ ነው", "Har’i guyyoota filattan keessa jira");
    case "after": return t("Your window has passed", "የመዝሪያ ጊዜዎ አልፏል", "Yeroon facaasaa keessan darbeera");
  }
}

export function windowForecast(result: WindowComparison, language: Language) {
  const t = translator(language);
  if (!result.overlap) return t(
    "These dates fall outside this forecast period.",
    "የአሁኑ ትንበያ እነዚህን ቀናት አያካትትም።",
    "Tilmaamni amma jiru guyyoota kana hin hammatu.",
  );
  const { start, end, days, rainMm } = result.overlap;
  const dates = days === 1 ? start : start + " – " + end;
  const measure = rainMm == null
    ? t("Rainfall total unavailable. Some readings are missing.", "አንዳንድ መረጃዎች ስለጎደሉ አጠቃላይ የዝናብ መጠን አይታወቅም።",
        "Ragaan tokko tokko waan hir’ateef ida’amni roobaa hin beekamu.")
    : t(`${rainMm} mm of precipitation forecast.`, `${rainMm} ሚ.ሜ ዝናብ ይጠበቃል።`, `Roobni ${rainMm} mm ni eegama.`);
  return t("Forecast coverage", "ትንበያ ያላቸው ቀናት", "Guyyoota tilmaama qaban") + " · " + dates + " · " + measure;
}

export function datePrompt(window: PlantingWindow, language: Language) {
  const t = translator(language);
  switch (windowIssue(window)) {
    case "empty": return t(
      "Ask a local development agent for sowing dates for this variety and field. Enter both dates under Planting window.",
      "ለዚህ ዝርያና እርሻ የሚሆኑ የመዝሪያ ቀናትን የልማት ሠራተኛ ይጠይቁ። ሁለቱንም ቀናት በመዝሪያ ጊዜ ስር ያስገቡ።",
      "Ogeessa misooma naannoo keessanii yeroo facaasaa sanyii fi lafa kanaaf ta’u gaafadhaa. Guyyoota lamaan Yeroo facaasaa jalatti galchaa.");
    case "incomplete": return t("Enter both dates.", "ሁለቱንም ቀናት ያስገቡ።", "Guyyoota lamaan galchaa.");
    case "invalid": return t("Check both calendar dates.", "ሁለቱንም ቀናት ያረጋግጡ።", "Guyyoota lamaan mirkaneessaa.");
    case "reversed": return t("The end date must be on or after the start date.",
      "የመጨረሻው ቀን ከመጀመሪያው ቀን መቅደም የለበትም።", "Guyyaan dhumaa guyyaa jalqabaa dura ta’uu hin qabu.");
    default: return "";
  }
}

export function alreadySown(language: Language) {
  return translator(language)(
    "The selected stage is after sowing. Choose Before sowing to plan a new planting.",
    "የመረጡት ደረጃ ከዘር በኋላ ነው። አዲስ ዘር ለማቀድ ከመዝራት በፊት የሚለውን ይምረጡ።",
    "Sadarkaan filattan erga facaafamee booda. Facaasa haaraa karoorfachuuf Facaasuu dura filadhaa.",
  );
}

export function readinessNote(language: Language) {
  return translator(language)(
    "Check soil moisture and field conditions with your local adviser before sowing. A calendar and forecast alone cannot confirm readiness.",
    "ከመዝራት በፊት የአፈር እርጥበትንና የእርሻውን ሁኔታ ከአካባቢዎ አማካሪ ጋር ያረጋግጡ። የቀን መቁጠሪያና ትንበያ ብቻ በቂ አይደሉም።",
    "Facaasuu dura jiidhina biyyee fi haala lafaa ogeessa naannoo waliin mirkaneessaa. Guyyaa fi tilmaamni qofti gahaa miti.",
  );
}
