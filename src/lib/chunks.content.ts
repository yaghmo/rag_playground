import type { Locale } from "./i18n/t";

const pair = (label: string, note: string): [string, string] => [label, note];

/** Copy for lesson 2. The live demo cuts with the lab's own chunker and bge-small's token count. */
const en = {
  description: "Why documents are cut into passages, what the passage size changes, and the two-line fix that names every passage.",
  idea: "A report is too long to hand over whole. It is cut into passages of a few hundred words, and the search returns passages, not pages.",
  flowTitle: "From a report to passages",
  flowCaption: "Passages never cross a heading or a page, so each one can cite the page it came from.",
  flow: {
    report: pair("Report", "160 pages of text"), sections: pair("Sections", "by heading and page"),
    passages: pair("Passages", "about 256 tokens"), named: pair("Named", "report name on top"),
  },
  compareTitle: "How big a passage?",
  compareCaption: "Bigger passages find the page more often, but each costs more to send. At the same budget, about 2,560 tokens, 10 passages of 256 found the page for 47 questions in 100, 5 passages of 512 for 43. The lab kept 256.",
  compare: {
    columns: ["Tokens per passage", "Right page in the first 10 passages", "Right report in the first 5"],
    rows: [
      ["128", "43 in 100", "79 in 100"],
      ["256", "47 in 100", "85 in 100"],
      ["512", "54 in 100", "89 in 100"],
    ],
  },
  tryTitle: "Cut a text yourself",
  tryIntro: "Paste any text and cut it at 128 and at 512 tokens. A token is a word or a piece of one, counted the way bge-small counts them, the model behind every number here.",
  demo: {
    inputLabel: "Your text",
    run: "Cut it",
    running: "Cutting…",
    statusExample: "Saved example: the opening of 3M's 2018 annual report. Paste your own text and press the button.",
    statusLive: "Cut live, with the same code the lab used.",
    notStored: "Your text is cut and sent back. It is not stored or logged.",
    tokens: "tokens",
    passage: "passage",
    passages: "passages",
    reasons: {
      capped: "You cut a lot of texts today. Try again tomorrow. Showing the saved example.",
      window: "The live chunker is closed. Showing the saved example.",
      "bad-input": "Paste some text, up to 20,000 characters. Showing the saved example.",
      unavailable: "The live chunker is not available right now. Showing the saved example.",
      error: "The chunker did not answer. Showing the saved example.",
    },
  },
  nameTitle: "Tell every passage where it came from",
  name: "Questions say “3M 2018”. A passage from a balance sheet says “Total current assets 13,709” and nothing about the company or the year. Writing the report's name at the top of every passage, before it is searched, gives the question something to match.",
  findingTitle: "What naming the passages bought",
  findingFigure: "71 → 85",
  findingText: "With the report's name at the top of every passage, the right report was among the first 5 results for 85 questions in 100, against 71.",
  findingSample: "FinanceBench: 150 questions over 84 annual reports, hybrid search, passages of 256 tokens. Free at question time.",
  teamQuestion: "What size are our passages, and does each one say which document it came from?",
  engIntro: "The settings behind the lesson.",
  eng: [
    "Chunker: structural units (headings, paragraphs) merged greedily up to the budget, sentences then words for oversized units, the last unit carried over as overlap; tables cut between rows with the header row on every piece. Never across a heading or a page break.",
    "Token count: bge-small-en-v1.5's WordPiece vocabulary, with [CLS] and [SEP]; the demo counts exactly as the lab did (checked on 315 saved texts).",
    "Chunk size table, hybrid@0.1: page hit@10 0.427, 0.473, 0.540 for 128, 256, 512; filing in the top 5 0.793, 0.847, 0.887.",
    "The name only as a filter (not in the text) needs something that picks the report first: with the planner of lesson 5 it ties (0.720 against 0.713), without it plain search drops to 0.420. The name stays in the text: free, and the only fix when nothing routes.",
  ],
  toc: { flow: "From a report to passages", compare: "How big a passage?", try: "Cut a text yourself", name: "Tell every passage where it came from", finding: "What naming the passages bought", team: "A question for your team", eng: "For engineers" },
};

const fr: typeof en = {
  description: "Pourquoi les documents sont découpés en passages, ce que change la taille d'un passage, et la correction de deux lignes qui nomme chaque passage.",
  idea: "Un rapport est trop long pour être transmis en entier. Il est découpé en passages de quelques centaines de mots, et la recherche renvoie des passages, pas des pages.",
  flowTitle: "D'un rapport aux passages",
  flowCaption: "Un passage ne traverse jamais un titre ni une page, pour pouvoir citer la page d'où il vient.",
  flow: {
    report: pair("Rapport", "160 pages de texte"), sections: pair("Sections", "par titre et par page"),
    passages: pair("Passages", "environ 256 tokens"), named: pair("Nommés", "nom du rapport en tête"),
  },
  compareTitle: "Quelle taille de passage ?",
  compareCaption: "Des passages plus grands trouvent plus souvent la page, mais chacun coûte plus cher à envoyer. À budget égal, environ 2 560 tokens, 10 passages de 256 trouvaient la page pour 47 questions sur 100, 5 passages de 512 pour 43. Le laboratoire a gardé 256.",
  compare: {
    columns: ["Tokens par passage", "Bonne page dans les 10 premiers passages", "Bon rapport dans les 5 premiers"],
    rows: [
      ["128", "43 sur 100", "79 sur 100"],
      ["256", "47 sur 100", "85 sur 100"],
      ["512", "54 sur 100", "89 sur 100"],
    ],
  },
  tryTitle: "Découpez un texte vous-même",
  tryIntro: "Collez n'importe quel texte et découpez-le à 128 et à 512 tokens. Un token est un mot ou un morceau de mot, compté comme le fait bge-small, le modèle derrière tous les chiffres ici.",
  demo: {
    inputLabel: "Votre texte",
    run: "Découper",
    running: "Découpage…",
    statusExample: "Exemple enregistré : le début du rapport annuel 2018 de 3M. Collez votre texte et appuyez sur le bouton.",
    statusLive: "Découpé en direct, avec le code même du laboratoire.",
    notStored: "Votre texte est découpé puis renvoyé. Il n'est ni stocké ni journalisé.",
    tokens: "tokens",
    passage: "passage",
    passages: "passages",
    reasons: {
      capped: "Vous avez découpé beaucoup de textes aujourd'hui. Réessayez demain. Voici l'exemple enregistré.",
      window: "Le découpage en direct est fermé. Voici l'exemple enregistré.",
      "bad-input": "Collez un texte de 20 000 caractères au plus. Voici l'exemple enregistré.",
      unavailable: "Le découpage en direct n'est pas disponible pour le moment. Voici l'exemple enregistré.",
      error: "Le découpage n'a pas répondu. Voici l'exemple enregistré.",
    },
  },
  nameTitle: "Dites à chaque passage d'où il vient",
  name: "Les questions disent « 3M 2018 ». Un passage de bilan dit « Total current assets 13,709 » et rien sur l'entreprise ni l'année. Écrire le nom du rapport en tête de chaque passage, avant la recherche, donne à la question quelque chose à quoi correspondre.",
  findingTitle: "Ce qu'a rapporté le nom sur chaque passage",
  findingFigure: "71 → 85",
  findingText: "Avec le nom du rapport en tête de chaque passage, le bon rapport était parmi les 5 premiers résultats pour 85 questions sur 100, contre 71.",
  findingSample: "FinanceBench : 150 questions sur 84 rapports annuels, recherche hybride, passages de 256 tokens. Gratuit au moment de la question.",
  teamQuestion: "Quelle taille font nos passages, et chacun dit-il de quel document il vient ?",
  engIntro: "Les réglages derrière la leçon.",
  eng: [
    "Découpage : unités de structure (titres, paragraphes) fusionnées jusqu'au budget, puis phrases puis mots pour les unités trop grandes, la dernière unité reprise en chevauchement ; tableaux coupés entre les lignes avec la ligne d'en-tête sur chaque morceau. Jamais à travers un titre ni un saut de page.",
    "Comptage des tokens : le vocabulaire WordPiece de bge-small-en-v1.5, avec [CLS] et [SEP] ; la démo compte exactement comme le laboratoire (vérifié sur 315 textes enregistrés).",
    "Tableau des tailles, hybrid@0.1 : page hit@10 0,427, 0,473, 0,540 pour 128, 256, 512 ; bon rapport dans les 5 premiers 0,793, 0,847, 0,887.",
    "Le nom seulement comme filtre (pas dans le texte) demande quelque chose qui choisit d'abord le rapport : avec le planificateur de la leçon 5, égalité (0,720 contre 0,713) ; sans lui, la recherche simple tombe à 0,420. Le nom reste dans le texte : gratuit, et seule correction quand rien n'oriente la recherche.",
  ],
  toc: { flow: "D'un rapport aux passages", compare: "Quelle taille de passage ?", try: "Découpez un texte vous-même", name: "Dites à chaque passage d'où il vient", finding: "Ce qu'a rapporté le nom sur chaque passage", team: "Une question pour votre équipe", eng: "Pour les ingénieurs" },
};

export const chunks: Record<Locale, typeof en> = { en, fr };
