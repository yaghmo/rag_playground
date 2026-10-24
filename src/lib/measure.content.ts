import type { Locale } from "./i18n/t";

const pair = (label: string, note: string): [string, string] => [label, note];

/** Copy for lesson 8. Sources: the lab's answer runs of 4, 5 and 6 October 2026 and the article's judge paragraph. */
const en = {
  description: "Why a score is only as good as the check behind it: an LLM judge against numbers compared in code, and one run against several.",
  idea: "Every number in this course comes from a check that called each answer right or wrong. Change the check and the number moves, even when the answers stay the same.",
  flowTitle: "How an answer gets its verdict",
  flowCaption: "When the reference is a bare number, code compares the figures. Everything else goes to an LLM judge.",
  flow: {
    answer: pair("Answer", "the model's words"), number: pair("Code check", "bare-number references"),
    llm: pair("LLM judge", "everything else"), verdict: pair("Verdict", "right or wrong"),
  },
  compareTitle: "Three judges, the same answers",
  compareCaption: "FinanceBench: the same 900 answers by Qwen3-8B (150 questions in six settings), judged three ways. The LLM judge is Gemini Flash-Lite.",
  compare: {
    columns: ["Judge", "How it decides", "Right answers, 5 passages", "Right answers, every right page", "Gain of the planning step"],
    rows: [
      ["First prompt", "An LLM, told that rounding is fine", "45.3%", "74.0%", "+12.7 points"],
      ["Prompt with a 1% tolerance", "The same LLM, told to accept 1%", "43.3%", "72.7%", "+11.3 points"],
      ["Numbers in code", "Code checks bare numbers, within 1% or at the reference's precision; the LLM judges the rest", "46.7%", "75.3%", "+14.7 points"],
    ],
  },
  demoTitle: "Five right answers marked wrong",
  demoIntro: "Every right page was in the context, and each answer gives the reference figure, rounded or written another way. The first judge failed all five.",
  demoColumns: ["Question", "Reference", "The answer", "First judge", "Told 1%", "Code"],
  cases: {
    financebench_id_06655: "Amazon, days payable, FY2017",
    financebench_id_04854: "General Mills, free cash flow, FY2020",
    financebench_id_04080: "Nike, inventory turnover, FY2021",
    financebench_id_04672: "3M, net property and equipment, FY2018",
    financebench_id_10420: "AES, return on assets, FY2022",
  },
  verdicts: { right: "Right", wrong: "Wrong" },
  demoQuote: "Told to accept 1%, the judge still failed 93.85 for 93.86, a gap of 0.01%, and gave its reason: the difference falls outside the acceptable rounding tolerance. A small judge model repeats the rule and does not do the arithmetic.",
  demoSource: "From the runs of 4, 5 and 6 October 2026: the model's real figures and each judge's verdict.",
  findingTitle: "One run is not a measurement",
  findingFigure: "82% → 76% → 82%",
  findingText: "I let the model think on the questions it failed, with as many right answers as a control, and projected the result over all 150 questions under each judge: about 82%, then 76%, then 82% again, from the same answers. Three verdicts on the controls moved it 6 points.",
  findingSample: "FinanceBench, Qwen3-8B with every right page; 37 to 41 failures and as many controls per judge. A projection, not a result: I stopped projecting and measured all 150 questions (lesson 7).",
  rules: "Three rules came out of it. Compare numbers in code, not in a prompt. After any change to a judge, count the verdicts that moved in both directions: a change of wording moved 21 of 900. And a tolerance is a decision: 4 verdicts here hang on the 1% itself.",
  teamQuestion: "When the score moves, do we know whether the assistant changed or the check did?",
  engIntro: "The settings behind the lesson.",
  eng: [
    "Code check: when the reference is a bare number (51 of 150 questions), the result is read from the answer's first sentence and its last sentence holding a figure. Right within 1%, or equal once rounded to the reference's precision. Percent against ratio, and thousands, millions or billions, are tried. When the code cannot decide, the LLM judges.",
    "Against the code, the LLM judge failed 21 of 354 numeric answers that were right (5.9%), and never passed one the code fails. The size of the gap did not matter: it failed 0.01% and passed 1.6%.",
    "Limits of the rule: unit words are not read, so “$5,466.312 billion” passes for 5,466 in millions (2 answers). The 99 prose references are still judged by the LLM alone.",
    "Differences under about 3 points between two judge prompts are not findings: a change of wording moved 2.3% of verdicts, 12 of the 21 not about a number.",
    "Cost: one free Gemini project runs about 500 judge calls a day; the code check makes no call.",
  ],
  toc: { flow: "How an answer gets its verdict", compare: "Three judges, the same answers", demo: "Five right answers marked wrong", finding: "One run is not a measurement", team: "A question for your team", eng: "For engineers" },
};

const fr: typeof en = {
  description: "Pourquoi un score ne vaut que la vérification qui le produit : un juge LLM face à des nombres comparés dans le code, et une exécution face à plusieurs.",
  idea: "Chaque nombre de ce cours vient d'une vérification qui a déclaré chaque réponse juste ou fausse. Changez la vérification et le nombre bouge, même quand les réponses restent les mêmes.",
  flowTitle: "Comment une réponse reçoit son verdict",
  flowCaption: "Quand la référence est un nombre seul, le code compare les chiffres. Tout le reste va à un juge LLM.",
  flow: {
    answer: pair("Réponse", "les mots du modèle"), number: pair("Vérification par le code", "références numériques"),
    llm: pair("Juge LLM", "tout le reste"), verdict: pair("Verdict", "juste ou faux"),
  },
  compareTitle: "Trois juges, les mêmes réponses",
  compareCaption: "FinanceBench : les mêmes 900 réponses de Qwen3-8B (150 questions dans six réglages), jugées de trois façons. Le juge LLM est Gemini Flash-Lite.",
  compare: {
    columns: ["Juge", "Comment il décide", "Bonnes réponses, 5 passages", "Bonnes réponses, toutes les bonnes pages", "Gain de l'étape de planification"],
    rows: [
      ["Premier prompt", "Un LLM, à qui l'on dit que l'arrondi est accepté", "45,3 %", "74,0 %", "+12,7 points"],
      ["Prompt avec une tolérance de 1 %", "Le même LLM, à qui l'on dit d'accepter 1 %", "43,3 %", "72,7 %", "+11,3 points"],
      ["Nombres dans le code", "Le code vérifie les nombres seuls, à 1 % près ou à la précision de la référence ; le LLM juge le reste", "46,7 %", "75,3 %", "+14,7 points"],
    ],
  },
  demoTitle: "Cinq bonnes réponses notées fausses",
  demoIntro: "Toutes les bonnes pages étaient dans le contexte, et chaque réponse donne le chiffre de référence, arrondi ou écrit autrement. Le premier juge les a toutes refusées.",
  demoColumns: ["Question", "Référence", "La réponse", "Premier juge", "Tolérance 1 %", "Code"],
  cases: {
    financebench_id_06655: "Amazon, délai de paiement fournisseurs, FY2017",
    financebench_id_04854: "General Mills, flux de trésorerie disponible, FY2020",
    financebench_id_04080: "Nike, rotation des stocks, FY2021",
    financebench_id_04672: "3M, immobilisations corporelles nettes, FY2018",
    financebench_id_10420: "AES, rentabilité des actifs, FY2022",
  },
  verdicts: { right: "Juste", wrong: "Faux" },
  demoQuote: "À qui l'on disait d'accepter 1 %, le juge a encore refusé 93,85 pour 93,86, un écart de 0,01 %, avec cette raison : la différence dépasse la tolérance d'arrondi acceptable. Un petit modèle juge répète la règle et ne fait pas le calcul.",
  demoSource: "Tiré des exécutions des 4, 5 et 6 octobre 2026 : les vrais chiffres du modèle et le verdict de chaque juge.",
  findingTitle: "Une exécution n'est pas une mesure",
  findingFigure: "82 % → 76 % → 82 %",
  findingText: "J'ai laissé le modèle réfléchir sur les questions qu'il ratait, avec autant de bonnes réponses en contrôle, et projeté le résultat sur les 150 questions sous chaque juge : environ 82 %, puis 76 %, puis à nouveau 82 %, à partir des mêmes réponses. Trois verdicts sur les contrôles l'ont fait bouger de 6 points.",
  findingSample: "FinanceBench, Qwen3-8B avec toutes les bonnes pages ; de 37 à 41 échecs et autant de contrôles par juge. Une projection, pas un résultat : j'ai arrêté de projeter et mesuré les 150 questions (leçon 7).",
  rules: "Trois règles en sont sorties. Comparer les nombres dans le code, pas dans un prompt. Après toute modification d'un juge, compter les verdicts qui ont bougé dans les deux sens : un changement de formulation en a déplacé 21 sur 900. Et une tolérance est une décision : ici, 4 verdicts dépendent du 1 % lui-même.",
  teamQuestion: "Quand le score bouge, savons-nous si c'est l'assistant qui a changé, ou la vérification ?",
  engIntro: "Les réglages derrière la leçon.",
  eng: [
    "Vérification par le code : quand la référence est un nombre seul (51 questions sur 150), le résultat est lu dans la première phrase de la réponse et dans sa dernière phrase qui contient un chiffre. Juste à 1 % près, ou égal une fois arrondi à la précision de la référence. Pourcentage contre ratio, et milliers, millions ou milliards, sont essayés. Quand le code ne peut pas trancher, le LLM juge.",
    "Face au code, le juge LLM a refusé 21 réponses numériques justes sur 354 (5,9 %), et n'en a jamais accepté une que le code refuse. La taille de l'écart ne comptait pas : il a refusé 0,01 % et accepté 1,6 %.",
    "Limites de la règle : les mots d'unité ne sont pas lus, si bien que « 5 466,312 milliards de dollars » passe pour 5 466 en millions (2 réponses). Les 99 références en texte sont toujours jugées par le LLM seul.",
    "Des écarts de moins de 3 points environ entre deux prompts de juge ne sont pas des résultats : un changement de formulation a déplacé 2,3 % des verdicts, dont 12 sur 21 sans rapport avec un nombre.",
    "Coût : un projet Gemini gratuit fait environ 500 appels de juge par jour ; la vérification par le code n'en fait aucun.",
  ],
  toc: { flow: "Comment une réponse reçoit son verdict", compare: "Trois juges, les mêmes réponses", demo: "Cinq bonnes réponses notées fausses", finding: "Une exécution n'est pas une mesure", team: "Une question pour votre équipe", eng: "Pour les ingénieurs" },
};

export const measure: Record<Locale, typeof en> = { en, fr };
