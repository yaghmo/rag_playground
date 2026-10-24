import type { Locale } from "./i18n/t";

const pair = (label: string, note: string): [string, string] => [label, note];

/** The search modes the saved results show, in the order the page lists them. */
export const MODES = ["bm25", "vector", "hybrid@0.1"] as const;
export type Mode = (typeof MODES)[number];

/** Copy for lesson 4. The saved results are one FinanceBench run (search.saved.json names it). */
const en = {
  description: "Searching by keywords, by meaning, or both: what each finds in annual reports, measured on 150 questions.",
  idea: "The search compares the question with every passage and keeps the closest. “Closest” can mean sharing words, sharing meaning, or a mix of both.",
  flowTitle: "Two rankings, one list",
  flowCaption: "A hybrid search ranks the passages twice, once by shared words and once by meaning, then merges the two lists. The weight says how much the keyword list counts.",
  flow: {
    question: pair("Question", "as asked"), bm25: pair("Keywords", "BM25: shared words"), vector: pair("Meaning", "closest numbers"),
    fuse: pair("Merge", "keywords weigh 0.1"), top: pair("Top passages", "the first 10"),
  },
  compareTitle: "Four ways to search",
  compareCaption: "One run, 150 questions over 84 annual reports, passages of 256 tokens with the report's name on top.",
  compare: {
    columns: ["Search", "Right page in the first 10", "Right report in the first 5"],
    rows: [
      ["Keywords only", "15 in 100", "42 in 100"],
      ["Meaning only", "47 in 100", "86 in 100"],
      ["Both, equal weight", "42 in 100", "78 in 100"],
      ["Both, keywords at 0.1", "47 in 100", "85 in 100"],
    ],
  },
  resultsTitle: "Two questions, three searches",
  resultsIntro: "The first three pages each search returned. The right page is marked.",
  resultsSource: "From the run of 2 October 2026: 150 questions, 84 reports, passages of 256 tokens with the report's name.",
  modeNames: { bm25: "Keywords", vector: "Meaning", "hybrid@0.1": "Both, keywords at 0.1" } as Record<Mode, string>,
  resultColumns: ["Search", "First three pages", "The right page"] as [string, string, string],
  rankFound: "Ranked {n}",
  rankMissing: "Not in the first 20",
  notes: [
    "The balance sheet never says “how much total assets did Costco have”: keywords miss it, meaning finds it first.",
    "Here the words match better than the meaning: keywords rank the page second, meaning brings other years. At weight 0.1 the mix follows meaning and misses too.",
  ],
  findingTitle: "What meaning bought over keywords",
  findingFigure: "15 → 47",
  findingText: "Searching by keywords alone found the right page for 15 questions in 100. Searching by meaning found it for 47.",
  findingSample: "FinanceBench: 150 questions over 84 annual reports, right page in the first 10 results, bge-small embedder. One run.",
  limit: "Keywords still find what meaning misses, as the second question shows. Long questions in plain language match too many words to rank well; exact terms such as a product code or an invoice number are where they help.",
  teamQuestion: "Does our search use keywords, meaning, or both, and who chose the weight?",
  engIntro: "The settings behind the lesson.",
  eng: [
    "Hybrid search: a BM25 ranking and a vector ranking of 20 candidates each, merged by reciprocal rank fusion (k 60). The BM25 weight scales its share; 0.1 is the app's default.",
    "On BEIR's FiQA, nDCG@10 rose as the BM25 weight fell: 0.351 at 1.0, 0.383 at 0.1. hybrid@0.1 stays within 0.005 of vector search alone.",
    "This run (passages with the report name): page hit@10 bm25 0.147, vector 0.473, hybrid@1.0 0.420, hybrid@0.1 0.473. Without the names, bm25 reached 0.160.",
    "The saved results show page ids as the run recorded them; two of PepsiCo's three are passages from the same page.",
  ],
  toc: { flow: "Two rankings, one list", compare: "Four ways to search", results: "Two questions, three searches", finding: "What meaning bought over keywords", team: "A question for your team", eng: "For engineers" },
};

const fr: typeof en = {
  description: "Chercher par mots-clés, par le sens, ou les deux : ce que chacun trouve dans des rapports annuels, mesuré sur 150 questions.",
  idea: "La recherche compare la question à chaque passage et garde les plus proches. « Proche » peut vouloir dire partager des mots, partager un sens, ou un mélange des deux.",
  flowTitle: "Deux classements, une liste",
  flowCaption: "Une recherche hybride classe les passages deux fois, une fois par mots communs et une fois par le sens, puis fusionne les deux listes. Le poids dit combien compte la liste par mots-clés.",
  flow: {
    question: pair("Question", "telle que posée"), bm25: pair("Mots-clés", "BM25 : mots communs"), vector: pair("Sens", "nombres les plus proches"),
    fuse: pair("Fusion", "mots-clés à 0,1"), top: pair("Premiers passages", "les 10 premiers"),
  },
  compareTitle: "Quatre façons de chercher",
  compareCaption: "Une exécution, 150 questions sur 84 rapports annuels, passages de 256 tokens avec le nom du rapport en tête.",
  compare: {
    columns: ["Recherche", "Bonne page dans les 10 premiers", "Bon rapport dans les 5 premiers"],
    rows: [
      ["Mots-clés seuls", "15 sur 100", "42 sur 100"],
      ["Sens seul", "47 sur 100", "86 sur 100"],
      ["Les deux, poids égal", "42 sur 100", "78 sur 100"],
      ["Les deux, mots-clés à 0,1", "47 sur 100", "85 sur 100"],
    ],
  },
  resultsTitle: "Deux questions, trois recherches",
  resultsIntro: "Les trois premières pages renvoyées par chaque recherche. La bonne page est marquée.",
  resultsSource: "Tiré de l'exécution du 2 octobre 2026 : 150 questions, 84 rapports, passages de 256 tokens avec le nom du rapport.",
  modeNames: { bm25: "Mots-clés", vector: "Sens", "hybrid@0.1": "Les deux, mots-clés à 0,1" } as Record<Mode, string>,
  resultColumns: ["Recherche", "Trois premières pages", "La bonne page"] as [string, string, string],
  rankFound: "Rang {n}",
  rankMissing: "Absente des 20 premiers",
  notes: [
    "Le bilan ne dit jamais « how much total assets did Costco have » : les mots-clés le ratent, le sens le trouve en premier.",
    "Ici les mots correspondent mieux que le sens : les mots-clés classent la page deuxième, le sens ramène d'autres années. À 0,1, le mélange suit le sens et la rate aussi.",
  ],
  findingTitle: "Ce que le sens a apporté face aux mots-clés",
  findingFigure: "15 → 47",
  findingText: "Chercher par mots-clés seuls trouvait la bonne page pour 15 questions sur 100. Chercher par le sens la trouvait pour 47.",
  findingSample: "FinanceBench : 150 questions sur 84 rapports annuels, bonne page dans les 10 premiers résultats, modèle bge-small. Une exécution.",
  limit: "Les mots-clés trouvent encore ce que le sens rate, comme le montre la seconde question. Les longues questions en langage courant partagent trop de mots pour bien classer ; les termes exacts, comme un code produit ou un numéro de facture, sont là où ils aident.",
  teamQuestion: "Notre recherche utilise-t-elle les mots-clés, le sens, ou les deux, et qui a choisi le poids ?",
  engIntro: "Les réglages derrière la leçon.",
  eng: [
    "Recherche hybride : un classement BM25 et un classement vectoriel de 20 candidats chacun, fusionnés par reciprocal rank fusion (k 60). Le poids BM25 règle sa part ; 0,1 est le réglage par défaut de l'application.",
    "Sur FiQA (BEIR), le nDCG@10 montait quand le poids BM25 baissait : 0,351 à 1,0, 0,383 à 0,1. hybrid@0.1 reste à 0,005 près de la recherche vectorielle seule.",
    "Cette exécution (passages avec le nom du rapport) : page hit@10 bm25 0,147, vecteurs 0,473, hybrid@1.0 0,420, hybrid@0.1 0,473. Sans les noms, bm25 atteignait 0,160.",
    "Les résultats enregistrés montrent les pages telles que l'exécution les a notées ; deux des trois de PepsiCo sont des passages de la même page.",
  ],
  toc: { flow: "Deux classements, une liste", compare: "Quatre façons de chercher", results: "Deux questions, trois recherches", finding: "Ce que le sens a apporté face aux mots-clés", team: "Une question pour votre équipe", eng: "Pour les ingénieurs" },
};

export const search: Record<Locale, typeof en> = { en, fr };
