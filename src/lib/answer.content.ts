import type { Locale } from "./i18n/t";

const pair = (label: string, note: string): [string, string] => [label, note];

/** Copy for lesson 7. The saved answers are one question of the reranker run of 15 October 2026 (search order). */
const en = {
  description: "How the model writes the answer from the passages, what the number of passages and thinking change, and why the right page is not the right answer.",
  idea: "The model writes the answer from the passages it is given, and only from them. How many it gets, and whether it thinks first, change what comes back.",
  flowTitle: "The last step",
  flowCaption: "The question and the passages go into one prompt. The answer cites each passage it uses as [1], [2].",
  flow: {
    passages: pair("Passages", "1 to 5"), prompt: pair("Prompt", "question and passages"),
    model: pair("Model", "Qwen3-8B, on a laptop"), answer: pair("Answer", "with its citations"),
  },
  compareTitle: "How many passages, and thinking",
  compareCaption: "FinanceBench: 150 questions over 84 annual reports, search order after the planning step. Answers by Qwen3-8B, checked against the reference.",
  compare: {
    columns: ["Setting", "Right answers", "Cost"],
    rows: [
      ["1 passage", "19 in 100", "275 tokens"],
      ["2 passages", "33 in 100", "541 tokens"],
      ["3 passages", "40 in 100", "789 tokens"],
      ["5 passages", "47 in 100", "1,304 tokens"],
      ["5 passages, thinking first", "55 in 100", "3 times the wait: 19.1 s against 6.3 s"],
      ["Every right page, a perfect search", "75 in 100", "950 tokens"],
    ],
  },
  demoTitle: "One question, more passages",
  demoIntro: "The same question answered from the first 1, 2, 3 and 5 passages.",
  demoNote: "The page the benchmark cites was in none of these passages. A nearby page held the same figures.",
  settings: { "planned@1": "1 passage", "planned@2": "2 passages", "planned@3": "3 passages", planned: "5 passages" },
  answerLabels: { reference: "Reference answer:", right: "Right", wrong: "Wrong" },
  demoSource: "From the run of 15 October 2026: the model's real answers, judged against the reference.",
  findingTitle: "Finding the page is not answering",
  findingFigure: "62 → 47",
  findingText: "The right page was among the passages for 62 questions in 100. The answer was right for 47.",
  findingSample: "FinanceBench: 150 questions over 84 annual reports, 5 passages after the planning step, Qwen3-8B. 12 answers were right without the cited page.",
  thinking: "Thinking first took the model from 47 to 55 right answers in 100: it fixed 17 and broke 5, and 8 answers came back empty because the reasoning used the whole budget. It stays off by default, for libraries where a wrong figure costs more than 13 seconds.",
  teamQuestion: "Do we measure whether the assistant finds the document, or whether its answer is right?",
  engIntro: "The settings behind the lesson.",
  eng: [
    "Generator: Qwen3-8B (Q4) on an 8 GB laptop GPU, temperature 0, 512 output tokens, thinking off. With thinking on, 2,048 tokens of reasoning on top of the 512 of the answer.",
    "Grading: a reference that is a bare number is compared in code (within 1%, or equal at its precision); the rest is judged by Gemini Flash-Lite against the reference and its justification. “I don't know” counts as wrong.",
    "With 5 passages the model said it did not know for 26 questions in 100; with every right page, for 9.",
    "With every page of the right evidence the model still failed 37 of 150: about 75% is the ceiling for any search change with this model and prompt.",
  ],
  toc: { flow: "The last step", compare: "How many passages, and thinking", demo: "One question, more passages", finding: "Finding the page is not answering", team: "A question for your team", eng: "For engineers" },
};

const fr: typeof en = {
  description: "Comment le modèle écrit la réponse à partir des passages, ce que changent le nombre de passages et la réflexion, et pourquoi la bonne page n'est pas la bonne réponse.",
  idea: "Le modèle écrit la réponse à partir des passages qu'on lui donne, et d'eux seuls. Leur nombre, et le fait qu'il réfléchisse d'abord, changent ce qui revient.",
  flowTitle: "La dernière étape",
  flowCaption: "La question et les passages entrent dans un seul prompt. La réponse cite chaque passage qu'elle utilise en [1], [2].",
  flow: {
    passages: pair("Passages", "de 1 à 5"), prompt: pair("Prompt", "question et passages"),
    model: pair("Modèle", "Qwen3-8B, sur un portable"), answer: pair("Réponse", "avec ses citations"),
  },
  compareTitle: "Combien de passages, et la réflexion",
  compareCaption: "FinanceBench : 150 questions sur 84 rapports annuels, ordre de la recherche après l'étape de planification. Réponses de Qwen3-8B, vérifiées contre la référence.",
  compare: {
    columns: ["Réglage", "Bonnes réponses", "Coût"],
    rows: [
      ["1 passage", "19 sur 100", "275 tokens"],
      ["2 passages", "33 sur 100", "541 tokens"],
      ["3 passages", "40 sur 100", "789 tokens"],
      ["5 passages", "47 sur 100", "1 304 tokens"],
      ["5 passages, réflexion d'abord", "55 sur 100", "3 fois l'attente : 19,1 s contre 6,3 s"],
      ["Toutes les bonnes pages, une recherche parfaite", "75 sur 100", "950 tokens"],
    ],
  },
  demoTitle: "Une question, plus de passages",
  demoIntro: "La même question, répondue à partir des 1, 2, 3 et 5 premiers passages.",
  demoNote: "La page que cite le test n'était dans aucun de ces passages. Une page voisine contenait les mêmes chiffres.",
  settings: { "planned@1": "1 passage", "planned@2": "2 passages", "planned@3": "3 passages", planned: "5 passages" },
  answerLabels: { reference: "Réponse de référence :", right: "Juste", wrong: "Faux" },
  demoSource: "Tiré de l'exécution du 15 octobre 2026 : les vraies réponses du modèle, jugées contre la référence.",
  findingTitle: "Trouver la page n'est pas répondre",
  findingFigure: "62 → 47",
  findingText: "La bonne page faisait partie des passages pour 62 questions sur 100. La réponse était juste pour 47.",
  findingSample: "FinanceBench : 150 questions sur 84 rapports annuels, 5 passages après l'étape de planification, Qwen3-8B. 12 réponses étaient justes sans la page citée.",
  thinking: "Réfléchir d'abord a fait passer le modèle de 47 à 55 bonnes réponses sur 100 : 17 corrigées, 5 cassées, et 8 réponses revenues vides parce que la réflexion avait épuisé le budget. Elle reste désactivée par défaut, pour les bibliothèques où un chiffre faux coûte plus que 13 secondes.",
  teamQuestion: "Mesurons-nous si l'assistant trouve le document, ou si sa réponse est juste ?",
  engIntro: "Les réglages derrière la leçon.",
  eng: [
    "Générateur : Qwen3-8B (Q4) sur un GPU de portable de 8 Go, température 0, 512 tokens de sortie, réflexion désactivée. Réflexion activée : 2 048 tokens de raisonnement en plus des 512 de la réponse.",
    "Notation : une référence qui n'est qu'un nombre est comparée dans le code (à 1 % près, ou égale à sa précision) ; le reste est jugé par Gemini Flash-Lite contre la référence et sa justification. « Je ne sais pas » compte comme faux.",
    "Avec 5 passages, le modèle disait ne pas savoir pour 26 questions sur 100 ; avec toutes les bonnes pages, pour 9.",
    "Avec toutes les pages de la bonne preuve, le modèle échouait encore sur 37 questions sur 150 : environ 75 % est le plafond de tout changement de recherche avec ce modèle et ce prompt.",
  ],
  toc: { flow: "La dernière étape", compare: "Combien de passages, et la réflexion", demo: "Une question, plus de passages", finding: "Trouver la page n'est pas répondre", team: "Une question pour votre équipe", eng: "Pour les ingénieurs" },
};

export const answer: Record<Locale, typeof en> = { en, fr };
