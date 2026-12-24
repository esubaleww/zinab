import { translator, type Crop, type Language } from "../language";

// General field checks only. Sources and field validation steps are in docs/plan.md.
export function fieldCheck(crop: Crop, language: Language): string {
  const t = translator(language);
  switch (crop) {
    case "Teff":
      return t("Check the surface of the seedbed for moisture as teff emerges.",
        "ጤፍ ሲበቅል የዘር አልጋው ወለል እርጥበት እንዳለው ይመልከቱ።",
        "Yeroo xaafiin biqilu jiidhina fuula lafa facaasaa ilaalaa.");
    case "Maize":
      return t("Check moisture around maize roots at flowering and while kernels fill.",
        "በቆሎ ሲያብብና ፍሬው ሲሞላ በሥሩ አካባቢ ያለውን እርጥበት ይፈትሹ።",
        "Boqqolloon yeroo daraaruu fi firii guutu jiidhina naannoo hiddaa ilaalaa.");
    case "Wheat":
      return t("Pay particular attention to soil moisture when wheat flowers.",
        "ስንዴ ሲያብብ ለአፈር እርጥበት ልዩ ትኩረት ይስጡ።",
        "Qamadiin yeroo daraaru jiidhina biyyeef xiyyeeffannoo addaa kennaa.");
    case "Sorghum":
      return t("Check for water stress as sorghum flowers and forms grain.",
        "ማሽላ ሲያብብና ፍሬ ሲይዝ የውሃ እጥረት እንዳለ ይፈትሹ።",
        "Bisingaan yeroo daraaruu fi firii godhatu hanqinni bishaanii jiraachuu ilaalaa.");
    case "Barley":
      return t("Check moisture as barley seedlings establish and again at flowering.",
        "ገብስ ሥር ሲሰድና ሲያብብ እርጥበቱን ይፈትሹ።",
        "Garbuu yeroo hidda qabatuu fi yeroo daraaru jiidhina ilaalaa.");
  }
}
