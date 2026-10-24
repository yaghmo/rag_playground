import type { Locale } from "./i18n/t";

/** A diagram box: its label and the note under it. */
const pair = (label: string, note: string): [string, string] => [label, note];

/** Copy for lesson 0. The walk is one real FinanceBench question, from the lab's anatomy-of-a-query material. */
const en = {
  description: "What RAG does, step by step, on one real question about an annual report.",
  idea: "RAG finds the right pages in your documents first, then lets the model answer from them and say where the answer came from.",
  compareTitle: "The model alone, or with your documents",
  compareCaption: "RAG stands for retrieval-augmented generation: retrieval finds the pages, generation writes the answer.",
  compare: {
    columns: ["What changes", "The model alone", "RAG"],
    rows: [
      ["Answers from", "What it learned in training", "Pages found in your documents"],
      ["Knows your documents", "No", "Yes, the ones you added"],
      ["Shows its source", "No", "Yes, every answer cites its pages"],
      ["When the page is not found", "Answers anyway, sometimes wrongly", "Can say it does not know"],
    ],
  },
  flowTitle: "Two moments",
  flowCaption: "A document is prepared once, when it is added. A question goes through four steps every time it is asked. Each box is a lesson of this course.",
  flow: {
    parse: pair("Read", "file to text"), chunk: pair("Cut", "into passages"), embed: pair("Embed", "text to numbers"), store: pair("Store", "two indexes"),
    question: pair("Question", "as typed"), plan: pair("Plan", "prepare the search"), search: pair("Search", "closest passages"), answer: pair("Answer", "with its sources"),
  },
  walkTitle: "One question, all the way through",
  walkIntro: "A real question from FinanceBench, a test of 150 questions over 84 annual reports. The answer is on a balance sheet that never says “quick ratio”.",
  walk: [
    {
      title: "The question",
      text: "Has AMCOR's quick ratio improved or declined between FY2023 and FY2022?",
    },
    {
      title: "Plan the search",
      text: "One short call to a small model rewrites nothing here, but picks the reports to search and says where the answer is printed. It never answers.",
    },
    {
      title: "Search",
      text: "Only the two AMCOR reports are searched. The balance sheet now ranks high, because the hint names its lines.",
    },
    {
      title: "Hand over the passages",
      text: "The 5 best passages go to the model, each with a number to cite.",
    },
    {
      title: "Answer, with its source",
      text: "The model computes the ratio for both years from the balance sheet figures and cites the page as [1].",
    },
  ],
  walkPlain: "Without the planning step, a search on the question as typed brings back passages about ratios in general and other companies. The balance sheet page is not in the first 10.",
  shotAlt: "AMCOR's 2023 balance sheet with cash, trade receivables and total current liabilities marked",
  shotCaption: "The page the answer is printed on: AMCOR's 2023 balance sheet. Marked: the lines the planner's hint named.",
  walkSource: "From the lab's run on FinanceBench, planner Gemini Flash-Lite. AMCOR_2020_10K is a wrong pick; the right report is also on the list, so the search still works.",
  findingTitle: "What planning the search bought",
  findingFigure: "47 → 75",
  findingText: "A plain search found the right page for 47 questions in 100. With a planning step before it, 75.",
  findingSample: "FinanceBench: 150 questions over 84 annual reports, right page in the first 10 results. Planner: Gemini Flash-Lite.",
  teamQuestion: "On how many real questions with known answers have we checked our assistant?",
  engIntro: "The same pipeline, in the terms you will meet.",
  eng: [
    "Retrieval: hybrid search, a BM25 keyword ranking and a vector ranking fused by reciprocal rank fusion (k 60, BM25 weight 0.1), 20 candidates per search, 5 chunks of 256 tokens sent to the model.",
    "The planner is one LLM call that returns JSON: a standalone query, the documents to search and hints. With 84 report names listed (about 1,450 prompt tokens) it took 2.6 s with Gemini Flash-Lite and 4.0 s with the local Qwen3-8B.",
    "Page hit@10 is the share of questions whose evidence page is among the first 10 chunks: 0.473 plain, 0.753 with the planner, 0.647 with Qwen3-8B as the planner.",
  ],
  toc: { compare: "The model alone, or with your documents", flow: "Two moments", walk: "One question, all the way through", finding: "What planning the search bought", team: "A question for your team", eng: "For engineers" },
};

const fr: typeof en = {
  description: "Ce que fait un RAG, étape par étape, sur une vraie question à propos d'un rapport annuel.",
  idea: "Un RAG trouve d'abord les bonnes pages dans vos documents, puis laisse le modèle répondre à partir d'elles et dire d'où vient la réponse.",
  compareTitle: "Le modèle seul, ou avec vos documents",
  compareCaption: "RAG signifie retrieval-augmented generation : la recherche trouve les pages, la génération écrit la réponse.",
  compare: {
    columns: ["Ce qui change", "Le modèle seul", "RAG"],
    rows: [
      ["Répond à partir de", "Ce qu'il a appris à l'entraînement", "Pages trouvées dans vos documents"],
      ["Connaît vos documents", "Non", "Oui, ceux que vous avez ajoutés"],
      ["Montre sa source", "Non", "Oui, chaque réponse cite ses pages"],
      ["Quand la page n'est pas trouvée", "Répond quand même, parfois à tort", "Peut dire qu'il ne sait pas"],
    ],
  },
  flowTitle: "Deux moments",
  flowCaption: "Un document est préparé une fois, quand il est ajouté. Une question passe par quatre étapes à chaque fois qu'elle est posée. Chaque case est une leçon de ce cours.",
  flow: {
    parse: pair("Lire", "fichier en texte"), chunk: pair("Découper", "en passages"), embed: pair("Vectoriser", "texte en nombres"), store: pair("Stocker", "deux index"),
    question: pair("Question", "telle que tapée"), plan: pair("Planifier", "préparer la recherche"), search: pair("Chercher", "passages proches"), answer: pair("Répondre", "avec ses sources"),
  },
  walkTitle: "Une question, de bout en bout",
  walkIntro: "Une vraie question de FinanceBench, un test de 150 questions sur 84 rapports annuels. La réponse se trouve dans un bilan qui ne dit jamais « quick ratio ».",
  walk: [
    {
      title: "La question",
      text: "Le quick ratio d'AMCOR s'est-il amélioré ou dégradé entre l'exercice 2022 et l'exercice 2023 ?",
    },
    {
      title: "Planifier la recherche",
      text: "Un court appel à un petit modèle ne réécrit rien ici, mais choisit les rapports à fouiller et dit où la réponse est imprimée. Il ne répond jamais.",
    },
    {
      title: "Chercher",
      text: "Seuls les deux rapports d'AMCOR sont fouillés. Le bilan remonte en tête, car l'indice nomme ses lignes.",
    },
    {
      title: "Transmettre les passages",
      text: "Les 5 meilleurs passages vont au modèle, chacun avec un numéro à citer.",
    },
    {
      title: "Répondre, avec sa source",
      text: "Le modèle calcule le ratio des deux années à partir des chiffres du bilan et cite la page en [1].",
    },
  ],
  walkPlain: "Sans l'étape de planification, une recherche sur la question telle que tapée ramène des passages sur les ratios en général et sur d'autres entreprises. La page du bilan n'est pas dans les 10 premiers.",
  shotAlt: "Le bilan 2023 d'AMCOR avec la trésorerie, les créances clients et le total du passif courant surlignés",
  shotCaption: "La page où la réponse est imprimée : le bilan 2023 d'AMCOR. Surlignées : les lignes que l'indice du planificateur nommait.",
  walkSource: "Tiré de l'exécution du laboratoire sur FinanceBench, planificateur Gemini Flash-Lite. AMCOR_2020_10K est un mauvais choix ; le bon rapport est aussi dans la liste, donc la recherche fonctionne quand même.",
  findingTitle: "Ce qu'a rapporté la planification",
  findingFigure: "47 → 75",
  findingText: "Une recherche simple trouvait la bonne page pour 47 questions sur 100. Avec une étape de planification avant elle, 75.",
  findingSample: "FinanceBench : 150 questions sur 84 rapports annuels, bonne page dans les 10 premiers résultats. Planificateur : Gemini Flash-Lite.",
  teamQuestion: "Sur combien de vraies questions à réponse connue avons-nous vérifié notre assistant ?",
  engIntro: "Le même pipeline, avec les termes que vous croiserez.",
  eng: [
    "Recherche : hybride, un classement par mots-clés BM25 et un classement vectoriel fusionnés par reciprocal rank fusion (k 60, poids BM25 0,1), 20 candidats par recherche, 5 passages de 256 tokens envoyés au modèle.",
    "Le planificateur est un appel LLM qui renvoie du JSON : une requête autonome, les documents à fouiller et des indices. Avec 84 noms de rapports listés (environ 1 450 tokens de prompt), il prenait 2,6 s avec Gemini Flash-Lite et 4,0 s avec Qwen3-8B en local.",
    "Page hit@10 est la part des questions dont la page de preuve est parmi les 10 premiers passages : 0,473 en simple, 0,753 avec le planificateur, 0,647 avec Qwen3-8B comme planificateur.",
  ],
  toc: { compare: "Le modèle seul, ou avec vos documents", flow: "Deux moments", walk: "Une question, de bout en bout", finding: "Ce qu'a rapporté la planification", team: "Une question pour votre équipe", eng: "Pour les ingénieurs" },
};

/** The real outputs shown under some steps of the walk, the same in both languages (null: none). */
export const walkCode: (string | null)[] = [
  null,
  `documents: AMCOR_2023_10K, AMCOR_2020_10K
hints: Consolidated Balance Sheets: cash, marketable securities,
       trade receivables, current liabilities`,
  null,
  `[1] AMCOR_2023_10K  Consolidated Balance Sheets … current assets …
[2] …`,
  null,
];

export const whatIsRag: Record<Locale, typeof en> = { en, fr };
