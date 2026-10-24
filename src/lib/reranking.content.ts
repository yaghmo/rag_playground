import type { Locale } from "./i18n/t";

const pair = (label: string, note: string): [string, string] => [label, note];

/** Copy for lesson 6. The saved answers are one question of the reranker run of 15 October 2026. */
const en = {
  description: "Why the order of the passages matters as much as finding them: a rule, a reranker, and what each did to the answers.",
  idea: "The search hands over its passages in an order, and the model reads the first few. Putting the right passage first can matter as much as finding it.",
  flowTitle: "Between the search and the model",
  flowCaption: "The search returns 20 candidates per search. Something reorders them, and only the first few are sent.",
  flow: {
    candidates: pair("Candidates", "20 per search"), order: pair("Reorder", "a rule or a reranker"),
    first: pair("First passages", "3 or 5 sent"), answer: pair("Answer", "lesson 7"),
  },
  compareTitle: "Five orders",
  compareCaption: "FinanceBench: 150 questions over 84 annual reports, after the planning step. Answers by Qwen3-8B, checked against the reference.",
  compare: {
    columns: ["Order", "How it ranks", "Right answers, 5 passages", "Right answers, 3 passages"],
    rows: [
      ["Search order", "As the search scored them", "47 in 100", "40 in 100"],
      ["Page type first", "A rule, no model: pages that print the statement the hints name go first", "55 in 100", "48 in 100"],
      ["Large reranker", "A second model reads the question with each passage and scores the pair", "58 in 100", "54 in 100"],
      ["Page type, then reranker", "The rule's groups, the reranker's order inside each", "56 in 100", "58 in 100"],
      ["Small reranker", "The same idea with a much smaller model", "Not run: it pushed right pages out", "Not run"],
    ],
  },
  demoTitle: "One question, four orders",
  demoIntro: "The right page was among the passages every time. Only its place changed.",
  settings: {
    planned: "Search order, 5 passages",
    typed: "Page type first, 5 passages",
    reranked: "Large reranker, 5 passages",
    "typed+reranked@3": "Page type, then reranker, 3 passages",
  },
  answerLabels: { reference: "Reference answer:", right: "Right", wrong: "Wrong" },
  demoSource: "From the run of 15 October 2026: the model's real answers, judged against the reference.",
  findingTitle: "What a better order bought",
  findingFigure: "−39%",
  findingText: "Page type first, then the reranker, sending 3 passages: 58 right answers in 100, against 55 for the best order before, which sent 5. The model read 39% less.",
  findingSample: "FinanceBench: 150 questions over 84 annual reports, answers by Qwen3-8B. 780 prompt tokens against 1,276.",
  limit: "Two limits. The page type rule was written for US annual reports while looking at this same test, and has not been checked on other documents. The small reranker made things worse: it prefers pages that talk about the idea a question names over the statement that holds the figure.",
  teamQuestion: "Do we pay to send the model every passage the search finds, or the best few in a good order?",
  engIntro: "The settings behind the lesson.",
  eng: [
    "Large reranker: bge-reranker-v2-m3 (568M), a cross-encoder scoring the query plus the planner's hints against each of the 20 candidates, fp16, max_length 512, batches of 8. It adds about 0.3 s per question (median 277 ms to 580 ms) and 1.4 GB of GPU memory.",
    "Page type rule: a page prints a statement when its first 300 characters name the balance sheet, the income statement or the cash flow statement and over 8% of its characters are digits. Three regular expressions, no model, no extra call.",
    "Questions with the right page in the first 5 passages, of 150: search order 93, small reranker (ms-marco-MiniLM-L6-v2, query alone) 82, large reranker 97, page type first 107.",
    "One passage stays unsafe: with the reranker first, the model says it does not know for 41% of the questions.",
  ],
  toc: { flow: "Between the search and the model", compare: "Five orders", demo: "One question, four orders", finding: "What a better order bought", team: "A question for your team", eng: "For engineers" },
};

const fr: typeof en = {
  description: "Pourquoi l'ordre des passages compte autant que les trouver : une règle, un reranker, et ce que chacun a fait aux réponses.",
  idea: "La recherche transmet ses passages dans un certain ordre, et le modèle lit les premiers. Mettre le bon passage en tête peut compter autant que le trouver.",
  flowTitle: "Entre la recherche et le modèle",
  flowCaption: "La recherche renvoie 20 candidats par recherche. Quelque chose les réordonne, et seuls les premiers sont envoyés.",
  flow: {
    candidates: pair("Candidats", "20 par recherche"), order: pair("Réordonner", "une règle ou un reranker"),
    first: pair("Premiers passages", "3 ou 5 envoyés"), answer: pair("Réponse", "leçon 7"),
  },
  compareTitle: "Cinq ordres",
  compareCaption: "FinanceBench : 150 questions sur 84 rapports annuels, après l'étape de planification. Réponses de Qwen3-8B, vérifiées contre la référence.",
  compare: {
    columns: ["Ordre", "Comment il classe", "Bonnes réponses, 5 passages", "Bonnes réponses, 3 passages"],
    rows: [
      ["Ordre de la recherche", "Tel que la recherche les a notés", "47 sur 100", "40 sur 100"],
      ["Type de page d'abord", "Une règle, sans modèle : les pages qui impriment l'état financier nommé par les indices passent en tête", "55 sur 100", "48 sur 100"],
      ["Grand reranker", "Un second modèle lit la question avec chaque passage et note la paire", "58 sur 100", "54 sur 100"],
      ["Type de page, puis reranker", "Les groupes de la règle, l'ordre du reranker dans chacun", "56 sur 100", "58 sur 100"],
      ["Petit reranker", "La même idée avec un modèle bien plus petit", "Non lancé : il faisait sortir les bonnes pages", "Non lancé"],
    ],
  },
  demoTitle: "Une question, quatre ordres",
  demoIntro: "La bonne page faisait partie des passages à chaque fois. Seule sa place changeait.",
  settings: {
    planned: "Ordre de la recherche, 5 passages",
    typed: "Type de page d'abord, 5 passages",
    reranked: "Grand reranker, 5 passages",
    "typed+reranked@3": "Type de page, puis reranker, 3 passages",
  },
  answerLabels: { reference: "Réponse de référence :", right: "Juste", wrong: "Faux" },
  demoSource: "Tiré de l'exécution du 15 octobre 2026 : les vraies réponses du modèle, jugées contre la référence.",
  findingTitle: "Ce qu'a rapporté un meilleur ordre",
  findingFigure: "−39 %",
  findingText: "Type de page d'abord, puis le reranker, en envoyant 3 passages : 58 bonnes réponses sur 100, contre 55 pour le meilleur ordre précédent, qui en envoyait 5. Le modèle a lu 39 % de moins.",
  findingSample: "FinanceBench : 150 questions sur 84 rapports annuels, réponses de Qwen3-8B. 780 tokens de prompt contre 1 276.",
  limit: "Deux limites. La règle du type de page a été écrite pour des rapports annuels américains en regardant ce même test, et n'a pas été vérifiée sur d'autres documents. Le petit reranker a empiré les choses : il préfère les pages qui parlent de l'idée nommée par la question à l'état financier qui contient le chiffre.",
  teamQuestion: "Payons-nous pour envoyer au modèle tous les passages trouvés, ou les meilleurs, dans un bon ordre ?",
  engIntro: "Les réglages derrière la leçon.",
  eng: [
    "Grand reranker : bge-reranker-v2-m3 (568M), un cross-encoder qui note la requête et les indices du planificateur face à chacun des 20 candidats, en fp16, max_length 512, par lots de 8. Il ajoute environ 0,3 s par question (médiane de 277 ms à 580 ms) et 1,4 Go de mémoire GPU.",
    "Règle du type de page : une page imprime un état financier quand ses 300 premiers caractères nomment le bilan, le compte de résultat ou le tableau des flux de trésorerie et que plus de 8 % de ses caractères sont des chiffres. Trois expressions régulières, aucun modèle, aucun appel en plus.",
    "Questions avec la bonne page dans les 5 premiers passages, sur 150 : ordre de la recherche 93, petit reranker (ms-marco-MiniLM-L6-v2, requête seule) 82, grand reranker 97, type de page d'abord 107.",
    "Un seul passage reste risqué : avec le reranker d'abord, le modèle dit ne pas savoir pour 41 % des questions.",
  ],
  toc: { flow: "Entre la recherche et le modèle", compare: "Cinq ordres", demo: "Une question, quatre ordres", finding: "Ce qu'a rapporté un meilleur ordre", team: "Une question pour votre équipe", eng: "Pour les ingénieurs" },
};

export const reranking: Record<Locale, typeof en> = { en, fr };
