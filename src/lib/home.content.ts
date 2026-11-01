import type { Locale } from "./i18n/t";

/** Which saved report page a row shows, and where on it the line sits (fractions of the image height). */
export type PageKey = "p58" | "p60";
export const pages: Record<PageKey, { src: string; width: number; height: number; top: number; height_: number }> = {
  // 3M 2018 10-K, page 58 (balance sheet), line "Property, plant and equipment — net 8,738"
  p58: { src: "/reports/3m-2018-p58.webp", width: 1158, height: 1072, top: 0.396, height_: 0.022 },
  // page 60 (cash flows), line "Purchases of property, plant and equipment (PP&E) (1,577)"
  p60: { src: "/reports/3m-2018-p60.webp", width: 1158, height: 1160, top: 0.435, height_: 0.021 },
};

export interface AnswerRow {
  setting: string;
  how: string;
  answer: string;
  right: boolean;
  /** right answers out of the 150 questions in the same run */
  score: number;
  lesson: string;
  page: PageKey;
  caption: string;
  line: string;
}

interface HomeContent {
  start: string;
  seeQuestion: string;
  proof: string;
  coversCaption: string;
  questionTitle: string;
  questionIntro: string;
  question: string;
  reference: string;
  right: string;
  wrong: string;
  scoreOf: string;
  lessonLink: string;
  sample: string;
  rows: AnswerRow[];
  courseTitle: string;
  courseIntro: string;
  lines: Record<string, string>;
  credit: string;
}

// Real outputs of run financebench_answers_20261017_133240 (lab repo), question financebench_id_04672.
const SCORES = [57, 82, 85, 114];

export const home: Record<Locale, HomeContent> = {
  en: {
    start: "Start the course",
    seeQuestion: "Follow one question",
    proof: "Built on 150 questions asked of 84 annual reports, with every answer checked.",
    coversCaption: "Five of the 84 reports: the 10-K filings of 3M, Amazon, Netflix, Microsoft and JPMorgan.",
    questionTitle: "One question, four answers",
    questionIntro: "The same question about 3M's 2018 report, sent through four versions of one pipeline. Pick one.",
    question: "What is the year end FY2018 net PPNE for 3M? Answer in USD billions.",
    reference: "Reference answer: $8.70 billion. PPNE is property, plant and equipment.",
    right: "Right",
    wrong: "Wrong",
    scoreOf: "of 150 questions right",
    lessonLink: "Lesson:",
    sample:
      "FinanceBench: 150 questions over 84 annual reports. Qwen3-8B answers from 5 passages; each answer is checked against the reference. One run, 17 October 2026.",
    rows: [
      {
        setting: "Plain search", how: "Searches all 84 reports at once.", answer: "“I do not know.”", right: false,
        score: SCORES[0], lesson: "search", page: "p58",
        caption: "The answer sits on page 58, the balance sheet. None of the 5 passages it found came from that page.",
        line: "Property, plant and equipment — net   8,738",
      },
      {
        setting: "Search that knows the report", how: "Reads the question first, then searches 3M's 2018 report only.",
        answer: "“$1.58 billion”", right: false, score: SCORES[1], lesson: "query", page: "p60",
        caption: "It found the right report, then took the wrong line: money spent on new equipment in 2018, page 60.",
        line: "Purchases of property, plant and equipment   (1,577)",
      },
      {
        setting: "Plus a reranker", how: "A second model reorders what the search found, best first.",
        answer: "“$8.738 billion”", right: true, score: SCORES[2], lesson: "reranking", page: "p58",
        caption: "The figure it gave, as printed on the balance sheet, page 58.",
        line: "Property, plant and equipment — net   8,738",
      },
      {
        setting: "The right page, handed over", how: "No search at all: the model is given the balance sheet. The ceiling.",
        answer: "“$8.738 billion”", right: true, score: SCORES[3], lesson: "answer", page: "p58",
        caption: "The page it was given: the balance sheet, page 58. Even then, 36 of the 150 answers were not right.",
        line: "Property, plant and equipment — net   8,738",
      },
    ],
    courseTitle: "The course",
    courseIntro: "In the order a question travels, from the report it reads to the answer you check.",
    lines: {
      "what-is-rag": "Search first, then answer from what was found.",
      documents: "Turning a PDF into text without losing its tables.",
      chunks: "Cutting a report into passages a search can return.",
      embeddings: "Turning text into numbers that measure meaning.",
      search: "Finding the passages closest to the question.",
      query: "Rewriting the question so the search knows where to look.",
      reranking: "Putting the best passage first.",
      answer: "Writing the reply from the passages, and only from them.",
      measure: "Checking right or wrong on questions with known answers.",
      compare: "Every setting at once, with the results I measured.",
      playground: "Your own document, cut, searched and answered.",
      quiz: "Nine questions to check it landed.",
    },
    credit: "Report pages: Form 10-K filings with the US Securities and Exchange Commission, as collected in FinanceBench.",
  },
  fr: {
    start: "Commencer le cours",
    seeQuestion: "Suivre une question",
    proof: "Construit sur 150 questions posées à 84 rapports annuels, chaque réponse vérifiée.",
    coversCaption: "Cinq des 84 rapports : les 10-K de 3M, Amazon, Netflix, Microsoft et JPMorgan.",
    questionTitle: "Une question, quatre réponses",
    questionIntro: "La même question sur le rapport 2018 de 3M, passée dans quatre versions d'un même pipeline. Choisissez-en une.",
    question: "What is the year end FY2018 net PPNE for 3M? Answer in USD billions.",
    reference: "Réponse de référence : 8,70 milliards de dollars. PPNE : immobilisations corporelles nettes.",
    right: "Juste",
    wrong: "Faux",
    scoreOf: "questions justes sur 150",
    lessonLink: "Leçon :",
    sample:
      "FinanceBench : 150 questions sur 84 rapports annuels. Qwen3-8B répond à partir de 5 passages ; chaque réponse est comparée à la référence. Une exécution, 17 octobre 2026.",
    rows: [
      {
        setting: "Recherche simple", how: "Cherche dans les 84 rapports à la fois.", answer: "« Je ne sais pas. »", right: false,
        score: SCORES[0], lesson: "search", page: "p58",
        caption: "La réponse est page 58, au bilan. Aucun des 5 passages trouvés ne venait de cette page.",
        line: "Property, plant and equipment — net   8,738",
      },
      {
        setting: "Recherche qui connaît le rapport", how: "Lit d'abord la question, puis cherche dans le seul rapport 2018 de 3M.",
        answer: "« 1,58 milliard de dollars »", right: false, score: SCORES[1], lesson: "query", page: "p60",
        caption: "Bon rapport, mauvaise ligne : l'argent dépensé en nouveaux équipements en 2018, page 60.",
        line: "Purchases of property, plant and equipment   (1,577)",
      },
      {
        setting: "Avec un reranker", how: "Un second modèle remet dans l'ordre ce que la recherche a trouvé, le meilleur d'abord.",
        answer: "« 8,738 milliards de dollars »", right: true, score: SCORES[2], lesson: "reranking", page: "p58",
        caption: "Le chiffre donné, tel qu'imprimé au bilan, page 58.",
        line: "Property, plant and equipment — net   8,738",
      },
      {
        setting: "La bonne page, fournie", how: "Aucune recherche : le modèle reçoit le bilan. Le plafond.",
        answer: "« 8,738 milliards de dollars »", right: true, score: SCORES[3], lesson: "answer", page: "p58",
        caption: "La page fournie : le bilan, page 58. Même ainsi, 36 réponses sur 150 n'étaient pas justes.",
        line: "Property, plant and equipment — net   8,738",
      },
    ],
    courseTitle: "Le cours",
    courseIntro: "Dans l'ordre où voyage une question, du rapport qu'elle lit à la réponse que vous vérifiez.",
    lines: {
      "what-is-rag": "Chercher d'abord, puis répondre avec ce qui a été trouvé.",
      documents: "Passer d'un PDF à du texte sans perdre ses tableaux.",
      chunks: "Découper un rapport en passages qu'une recherche peut renvoyer.",
      embeddings: "Transformer un texte en nombres qui mesurent le sens.",
      search: "Trouver les passages les plus proches de la question.",
      query: "Réécrire la question pour que la recherche sache où chercher.",
      reranking: "Mettre le meilleur passage en premier.",
      answer: "Rédiger la réponse à partir des passages, et d'eux seuls.",
      measure: "Compter juste ou faux sur des questions à réponse connue.",
      compare: "Tous les réglages à la fois, avec les résultats mesurés.",
      playground: "Votre propre document, découpé, cherché et interrogé.",
      quiz: "Neuf questions pour vérifier que c'est passé.",
    },
    credit: "Pages de rapports : formulaires 10-K déposés auprès de la SEC américaine, tels que rassemblés dans FinanceBench.",
  },
};
