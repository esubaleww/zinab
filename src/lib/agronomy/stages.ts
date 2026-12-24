import type { Crop, Language } from "../language";

// Broad field observations, chosen by the grower. See docs/plan.md for sources.
export const stages = [
  "planning", "emergence", "vegetative", "flowering", "grainFill", "maturity",
] as const;
export type Stage = (typeof stages)[number];

type Copy = Record<Language, string>;
type Observation = { marker: Copy; check: Copy };

function text(en: string, am: string, om: string): Copy {
  return { en, am, om };
}

const labels: Record<Stage, Copy> = {
  planning: text("Before sowing", "ከመዝራት በፊት", "Facaasuu dura"),
  emergence: text("Emergence", "ብቅለት", "Biqiluu"),
  vegetative: text("Leaf growth", "የቅጠል ዕድገት", "Guddina baalaa"),
  flowering: text("Flowering", "አበባ ማውጣት", "Daraaruu"),
  grainFill: text("Grain filling", "ፍሬ መሙላት", "Firii guutuu"),
  maturity: text("Maturity", "መድረስ", "Bilchaachuu"),
};

const beforeSowing = text(
  "You have not sown this crop yet.",
  "ይህን ሰብል ገና አልዘሩም።",
  "Midhaan kana hanga ammaatti hin facaasne.",
);
const firstShoots = text(
  "You have sown the seed and are waiting for shoots or seeing the first leaves.",
  "ዘርተዋል። ቡቃያውን እየጠበቁ ነው ወይም የመጀመሪያዎቹ ቅጠሎች ታይተዋል።",
  "Sanyii facaastaniittu. Biqila eegaa jirtu ykn baalli jalqabaa mul’ateera.",
);
const sideShoots = text(
  "New leaves unfold and side shoots grow from the base.",
  "አዲስ ቅጠሎች ይዘረጋሉ፣ ከግንዱም ሥር አዲስ ቡቃያዎች ይወጣሉ።",
  "Baalli haaraan ni diriira, dameewwanis hundee irraa ni biqilu.",
);
const softGrain = text(
  "Soft grains swell inside the head and gradually firm up.",
  "ለስላሳ ፍሬዎች በዛላው ውስጥ እየተሞሉ ቀስ በቀስ ይጠነክራሉ።",
  "Firiin lallaafaan mataa midhaanii keessatti guutamee suuta suuta jabaata.",
);

const guide: Record<Crop, Record<Stage, Observation>> = {
  Teff: {
    planning: {
      marker: beforeSowing,
      check: text(
        "Look for large clods and a hard crust where the tiny teff seed will lie.",
        "ጥቃቅን የጤፍ ዘሮች በሚያርፉበት ቦታ ትልልቅ ጓልና የጠጠረ የአፈር ሽፋን እንዳለ ይመልከቱ።",
        "Bakka sanyiin xaafii xixiqqaan qubatuutti biyyee gurguddaa walitti qabamee fi fuula biyyee jabaate ilaalaa.",
      ),
    },
    emergence: {
      marker: firstShoots,
      check: text(
        "Check surface moisture and look for bare patches among the fine teff shoots.",
        "የአፈሩን የላይኛውን ክፍል እርጥበት ይፈትሹ። ጤፍ ያልበቀለበት ቦታ ይፈልጉ።",
        "Jiidhina fuula biyyee fi bakka xaafiin hin biqille ilaalaa.",
      ),
    },
    vegetative: {
      marker: sideShoots,
      check: text(
        "Check for weeds growing taller than the young teff.",
        "ከጤፉ በላይ የረዘመ አረም እንዳለ ይመልከቱ።",
        "Marga xaafii biqilaa caalaa dheerate ilaalaa.",
      ),
    },
    flowering: {
      marker: text(
        "Tiny flowers open on the branches of the teff head.",
        "በጤፉ ዘለላ ቅርንጫፎች ላይ ጥቃቅን አበቦች ይከፈታሉ።",
        "Daraaraan xixiqqaan dameewwan mataa xaafii irratti ni banama.",
      ),
      check: text(
        "Compare several teff heads for open flowers and bent stems.",
        "በተለያዩ የጤፍ ዘለላዎች ላይ የተከፈቱ አበቦችንና የታጠፉ ግንዶችን ይመልከቱ።",
        "Mataa xaafii hedduu irratti daraaraa banamee fi jirma dabe wal bira qabaa ilaalaa.",
      ),
    },
    grainFill: {
      marker: text(
        "Tiny grains form along the branches of the teff head.",
        "በጤፉ ዘለላ ቅርንጫፎች ላይ ጥቃቅን ፍሬዎች ይፈጠራሉ።",
        "Firiin xixiqqaan dameewwan mataa xaafii irratti ni uumama.",
      ),
      check: text(
        "Look for teff stems lying flat under the weight of the heads.",
        "በዘለላው ክብደት መሬት ላይ የተኙ የጤፍ ግንዶችን ይፈልጉ።",
        "Jirma xaafii ulfaatina mataatiin lafatti kufe ilaalaa.",
      ),
    },
    maturity: {
      marker: text(
        "The fine stalks carrying the teff grains turn yellow.",
        "የጤፉን ፍሬ የያዙት ቀጫጭን አገዳዎች ቢጫ ይሆናሉ።",
        "Dameewwan haphii firii xaafii baatan keelloo ta’u.",
      ),
      check: text(
        "Look for loose teff grains on the ground beneath the heads.",
        "ከዘለላዎቹ ሥር መሬት ላይ የረገፈ የጤፍ ፍሬ እንዳለ ይመልከቱ።",
        "Firii xaafii mataa isaa jala lafatti harca’e ilaalaa.",
      ),
    },
  },
  Maize: {
    planning: {
      marker: beforeSowing,
      check: text(
        "Compare soil moisture along the planned maize rows.",
        "በቆሎ ለመዝራት ባቀዱባቸው ረድፎች የአፈር እርጥበትን ያነጻጽሩ።",
        "Jiidhina biyyee sararoota boqqolloo itti facaasuuf yaaddan irratti wal bira qabaa ilaalaa.",
      ),
    },
    emergence: {
      marker: firstShoots,
      check: text(
        "Walk the maize rows and look for gaps or shoots trapped under a crust.",
        "በበቆሎ ረድፎች መካከል ክፍተት ወይም በጠጠረ አፈር ሥር የቀረ ቡቃያ ይፈልጉ።",
        "Sararoota boqqolloo keessa deemuun bakka duwwaa ykn biqila biyyee jabaate jala hafe ilaalaa.",
      ),
    },
    vegetative: {
      marker: text(
        "Broad leaves unfold from the centre as the maize stalk grows taller.",
        "የበቆሎው አገዳ ሲረዝም ሰፋፊ ቅጠሎች ከመሃል ይዘረጋሉ።",
        "Yeroo jirmi boqqolloo dheeratu baalli bal’aan gidduudhaa ni diriira.",
      ),
      check: text(
        "Compare the newest leaves on neighbouring maize plants for damage.",
        "በአጠገብ ያሉ የበቆሎ ተክሎችን አዲስ ቅጠሎች ለጉዳት ይፈትሹ።",
        "Baala haaraa boqqolloo wal cinaa jiru irratti miidhaan jiraachuu ilaalaa.",
      ),
    },
    flowering: {
      marker: text(
        "Tassels shed pollen at the top and silks appear on the ears.",
        "ከበቆሎው ጫፍ የአበባ ብናኝ ይረግፋል፣ ከእሸቱም ፀጉር ይወጣል።",
        "Gubbaa boqqolloo irraa daakuun daraaraa harca’a, rifeensi boqqolloos ni mul’ata.",
      ),
      check: text(
        "Check moisture around maize roots and see whether silks appear while pollen falls.",
        "በበቆሎው ሥር አካባቢ እርጥበቱን ይፈትሹ። ብናኝ ሲረግፍ ፀጉሩ መውጣቱን ይመልከቱ።",
        "Jiidhina naannoo hidda boqqolloo fi yeroo daakuun daraaraa harca’u rifeensi mul’achuu isaa ilaalaa.",
      ),
    },
    grainFill: {
      marker: text(
        "Kernels swell on the cob and their milky centres thicken.",
        "የበቆሎ ፍሬዎች ይሞላሉ፣ እንደ ወተት ያለው ውስጣቸውም ይወፍራል።",
        "Firiin boqqolloo ni guuta, dhangala’aan akka aannanii keessa jirus ni furdata.",
      ),
      check: text(
        "Check for missing or small kernels at the tips of several maize ears.",
        "በተለያዩ የበቆሎ እሸቶች ጫፍ ላይ ያልሞሉ ወይም ትንንሽ ፍሬዎችን ይፈልጉ።",
        "Fiixee boqqolloo hedduu irratti bakka firii hin qabnee fi firii xixiqqaa ilaalaa.",
      ),
    },
    maturity: {
      marker: text(
        "Kernels harden and a dark layer forms where each kernel joins the cob.",
        "ፍሬዎቹ ይጠነክራሉ፣ ከጉማጁ ጋር በሚገናኙበት ቦታም ጥቁር ሽፋን ይፈጠራል።",
        "Firiin ni jabaata, bakka itti qabatettis baqqaan gurraachi ni uumama.",
      ),
      check: text(
        "Compare the bases of kernels from several maize ears. Check grain moisture separately.",
        "ከተለያዩ የበቆሎ ዛላዎች የፍሬዎቹን ሥር ያነጻጽሩ። የፍሬውን እርጥበት ለብቻው ይፈትሹ።",
        "Jala firii boqqolloo hedduu wal bira qabaa ilaalaa. Jiidhina firii addaan safaraa.",
      ),
    },
  },
  Wheat: {
    planning: {
      marker: beforeSowing,
      check: text(
        "Check moisture at the intended wheat seed depth in several spots.",
        "ስንዴ ለመዝራት ባቀዱት ጥልቀት የተለያዩ ቦታዎችን እርጥበት ይፈትሹ።",
        "Gad fageenya qamadii itti facaasuuf yaaddanitti jiidhina bakka hedduu ilaalaa.",
      ),
    },
    emergence: {
      marker: firstShoots,
      check: text(
        "Compare wheat emergence on high and low ground.",
        "በከፍታና ዝቅተኛ ቦታዎች የስንዴውን ብቅለት ያነጻጽሩ።",
        "Biqila qamadii lafa ol ka’aa fi gadi bu’aa irratti wal bira qabaa ilaalaa.",
      ),
    },
    vegetative: {
      marker: sideShoots,
      check: text(
        "Compare the number of green shoots at the base of several wheat plants.",
        "በተለያዩ የስንዴ ተክሎች ሥር ያሉ አረንጓዴ ቡቃያዎችን ብዛት ያነጻጽሩ።",
        "Baay’ina biqila magariisaa hundee qamadii hedduu irratti wal bira qabaa ilaalaa.",
      ),
    },
    flowering: {
      marker: text(
        "Small yellow pollen sacs hang from the wheat heads.",
        "ከስንዴው ዛላ ትንንሽ ቢጫ የአበባ ብናኝ ከረጢቶች ይንጠለጠላሉ።",
        "Korojoowwan xixiqqoon keelloon daakuu daraaraa qaban mataa qamadii irraa ni rarra’u.",
      ),
      check: text(
        "Check the soil near wheat roots for dry patches during flowering.",
        "ስንዴው ሲያብብ ከሥሩ አጠገብ የደረቀ አፈር እንዳለ ይመልከቱ።",
        "Yeroo qamadiin daraaru naannoo hidda isaa irratti biyyee goge ilaalaa.",
      ),
    },
    grainFill: {
      marker: softGrain,
      check: text(
        "Check whether the upper leaves below the wheat heads are still green.",
        "ከስንዴው ዛላ በታች ያሉ የላይኛው ክፍል ቅጠሎች ገና አረንጓዴ መሆናቸውን ይፈትሹ።",
        "Baalli gubbaa mataa qamadii jalatti argamu ammallee magariisa ta’uu ilaalaa.",
      ),
    },
    maturity: {
      marker: text(
        "Wheat grains harden and the heads lose their green colour.",
        "የስንዴ ፍሬዎች ይጠነክራሉ፣ ዛላዎቹም አረንጓዴ ቀለማቸውን ያጣሉ።",
        "Firiin qamadii ni jabaata, mataan isaas halluu magariisaa ni dhaba.",
      ),
      check: text(
        "Compare grain firmness in wheat heads from different parts of the field.",
        "ከተለያዩ የእርሻው ክፍሎች የስንዴ ፍሬዎችን ጥንካሬ ያነጻጽሩ።",
        "Jabina firii qamadii kutaalee lafa qonnaa garaagaraa keessaa wal bira qabaa ilaalaa.",
      ),
    },
  },
  Sorghum: {
    planning: {
      marker: beforeSowing,
      check: text(
        "Look for hard surface crusts in the sorghum seedbed.",
        "በማሽላ መዝሪያው ላይ የጠጠረ የአፈር ሽፋን እንዳለ ይፈትሹ።",
        "Lafa bisingaa itti facaastan irratti fuula biyyee jabaate ilaalaa.",
      ),
    },
    emergence: {
      marker: firstShoots,
      check: text(
        "Look for sorghum shoots struggling to break through the soil surface.",
        "አፈሩን ጥሰው ለመውጣት የተቸገሩ የማሽላ ቡቃያዎችን ይፈልጉ።",
        "Biqila bisingaa fuula biyyee cabsee ba’uu dadhabe ilaalaa.",
      ),
    },
    vegetative: {
      marker: text(
        "New leaves unfold from a tight roll in the centre of the sorghum plant.",
        "በማሽላው መሃል ተጠቅልለው የነበሩ አዲስ ቅጠሎች ይዘረጋሉ።",
        "Baalli haaraan gidduu bisingaatti maramee ture ni diriira.",
      ),
      check: text(
        "Compare sorghum height and new leaf growth across the field.",
        "በእርሻው ዙሪያ የማሽላውን ቁመትና የአዲስ ቅጠሎችን ዕድገት ያነጻጽሩ።",
        "Dheerina bisingaa fi guddina baala haaraa guutuu lafa qonnaa irratti wal bira qabaa ilaalaa.",
      ),
    },
    flowering: {
      marker: text(
        "Yellow flowers appear first at the tip of the sorghum head and spread downwards.",
        "ቢጫ አበቦች መጀመሪያ በማሽላው ዛላ ጫፍ ይታያሉ፣ ከዚያም ወደ ታች ይስፋፋሉ።",
        "Daraaraan keelloon fiixee mataa bisingaa irraa eegalee gara gadiitti babal’ata.",
      ),
      check: text(
        "Check moisture at the sorghum roots as flowering moves down the head.",
        "አበባው ወደ ዛላው ታችኛው ክፍል ሲስፋፋ በማሽላው ሥር ያለውን እርጥበት ይፈትሹ።",
        "Yeroo daraaraan mataa bisingaa irra gara gadiitti babal’atu jiidhina naannoo hiddaa ilaalaa.",
      ),
    },
    grainFill: {
      marker: softGrain,
      check: text(
        "Compare grains near the tip and base of several sorghum heads for shrivelling.",
        "በተለያዩ የማሽላ ዛላዎች ጫፍና ሥር የተጨማደዱ ፍሬዎች እንዳሉ ይመልከቱ።",
        "Firii shuntuure fiixee fi jala mataa bisingaa hedduu irratti ilaalaa.",
      ),
    },
    maturity: {
      marker: text(
        "A dark layer appears at the base of the firm sorghum grain.",
        "በጠነከረው የማሽላ ፍሬ ሥር ጥቁር ሽፋን ይታያል።",
        "Jala firii bisingaa jabaatee irratti baqqaan gurraachi ni mul’ata.",
      ),
      check: text(
        "Check for the dark layer on several sorghum heads, including late ones.",
        "ዘግይተው የወጡትን ጨምሮ በተለያዩ የማሽላ ዛላዎች ፍሬ ላይ ጥቁር ሽፋኑን ይፈልጉ።",
        "Mataa bisingaa booda ba’es dabalatee mataa hedduu irraa firii fudhaatii baqqaa gurraacha ilaalaa.",
      ),
    },
  },
  Barley: {
    planning: {
      marker: beforeSowing,
      check: text(
        "Look for standing water in low spots of the planned barley field.",
        "ገብስ ለመዝራት ባቀዱበት ማሳ ዝቅተኛ ቦታዎች የተኛ ውሃ እንዳለ ይመልከቱ።",
        "Lafa garbuu itti facaasuuf yaaddan keessaa bakka gadi bu’aatti bishaan ciise ilaalaa.",
      ),
    },
    emergence: {
      marker: firstShoots,
      check: text(
        "Check moisture around the young barley roots in several places.",
        "በተለያዩ ቦታዎች በገብስ ቡቃያ ሥር አካባቢ ያለውን እርጥበት ይፈትሹ።",
        "Bakka hedduutti jiidhina naannoo hidda biqila garbuu ilaalaa.",
      ),
    },
    vegetative: {
      marker: sideShoots,
      check: text(
        "Look for yellowing or dying side shoots at the base of barley plants.",
        "በገብሱ ሥር ቢጫ የሆኑ ወይም የሚደርቁ የጎን ቡቃያዎችን ይፈልጉ።",
        "Dameewwan hundee garbuu irraa biqilanii keelloo ta’an ykn gogaa jiran ilaalaa.",
      ),
    },
    flowering: {
      marker: text(
        "The head is about to emerge or just emerging. Barley flowers can stay hidden.",
        "የገብሱ ዛላ ሊወጣ ነው ወይም መውጣት ጀምሯል። አበቦቹ ላይታዩ ይችላሉ።",
        "Mataan garbuu ba’uuf jira ykn ba’uu eegaleera. Daraaraan isaa dhokatee hafuu danda’a.",
      ),
      check: text(
        "Check soil moisture near the barley roots as the heads emerge.",
        "የገብሱ ዛላዎች ሲወጡ ከሥሩ አጠገብ ያለውን የአፈር እርጥበት ይፈትሹ።",
        "Yeroo mataan garbuu ba’u jiidhina biyyee naannoo hiddaa ilaalaa.",
      ),
    },
    grainFill: {
      marker: softGrain,
      check: text(
        "Look for damage to the upper barley leaves and the bristles on the heads.",
        "በገብሱ የላይኛው ክፍል ቅጠሎችና በዛላው ጢም ላይ ጉዳት እንዳለ ይፈትሹ።",
        "Miidhaa baala gubbaa garbuu fi rifeensa mataa isaa irratti mul’atu ilaalaa.",
      ),
    },
    maturity: {
      marker: text(
        "The barley grain coverings and the stem just below the head lose their green colour.",
        "የገብስ ፍሬ ሽፋንና ከዛላው ሥር ያለው አገዳ አረንጓዴ ቀለማቸውን ያጣሉ።",
        "Qolli firii garbuu fi jirmi mataa isaa jala jiru halluu magariisaa ni dhabu.",
      ),
      check: text(
        "Compare late barley shoots with the main stems for green heads.",
        "ዘግይተው የበቀሉትንና ዋናዎቹን የገብስ አገዳዎች በማነጻጸር አረንጓዴ ዛላዎችን ይፈልጉ።",
        "Damee garbuu booda biqilee fi jirma guddaa wal bira qabuun mataa magariisaa ilaalaa.",
      ),
    },
  },
};

export function stageLabel(stage: Stage, language: Language): string {
  return labels[stage][language];
}

export function stageMarker(crop: Crop, stage: Stage, language: Language): string {
  return guide[crop][stage].marker[language];
}

export function stageCheck(crop: Crop, stage: Stage, language: Language): string {
  return guide[crop][stage].check[language];
}
