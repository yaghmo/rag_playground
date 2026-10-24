import type { Locale } from "./i18n/t";

const pair = (label: string, note: string): [string, string] => [label, note];

/** Copy for lesson 1. The three texts in documents.saved.json are the readers' real output on one page. */
const en = {
  description: "How a PDF becomes text, what three readers keep of a balance sheet, and why the table's header matters.",
  idea: "Before anything can be searched, a file has to become text. The reader you choose decides what survives: tables, headings, scanned pages.",
  flowTitle: "The first step",
  flowCaption: "Everything after the reader works on its text. What it drops, no later step can bring back.",
  flow: { file: pair("File", "PDF, Word, slides"), reader: pair("Reader", "file to text"), text: pair("Text", "with or without tables"), passages: pair("Passages", "lesson 2") },
  compareTitle: "Three readers",
  compareCaption: "Measured on 3M's 2018 annual report, 160 pages. Docling's time is the lab's measure on CPU.",
  compare: {
    columns: ["Reader", "On a balance sheet", "Headings", "Scanned pages", "Time"],
    rows: [
      ["pypdfium2", "Every row on its own line. The years appear once, at the top.", "No", "No", "0.9 s for the report"],
      ["markitdown", "The table falls apart: the years and some rows end up outside it.", "No", "No", "33 s for the report"],
      ["Docling", "One table, with the years in its header row.", "Yes", "Yes, it reads them (OCR)", "About 6 min per 100 pages"],
    ],
  },
  pageTitle: "One page, read three times",
  pageIntro: "The top of 3M's 2018 balance sheet, as each reader hands it on. Look for the years.",
  shotAlt: "3M's 2018 balance sheet, page 58",
  shotCaption: "The page itself: 3M's consolidated balance sheet, 2018 against 2017.",
  savedTitles: { pypdfium2: "pypdfium2", markitdown: "markitdown", docling: "Docling" },
  savedSource: "3M 2018 annual report, page 58, read on 24 October 2026 with each reader's defaults. Shown down to total current assets.",
  headerTitle: "Why the header row matters",
  header: "A page like this is longer than one passage. Cut it, and the passages after the first are rows of figures with no year and no statement name: “Accounts payable 2,266 1,945”. Which one is 2018? The model has to guess.",
  findingTitle: "What the header row bought",
  findingFigure: "70 → 82",
  findingText: "Putting the header row back at the top of every passage cut from a statement page: 82 right answers out of 150 instead of 70, with no more text sent to the model.",
  findingSample: "FinanceBench: 150 questions over 84 annual reports. Answers by Qwen3-8B from 5 passages, planning step on. 14 fixed, 2 broken.",
  teamQuestion: "Which reader turns our documents into text, and has anyone looked at what it does to our tables?",
  engIntro: "What the readers do, and what was tested.",
  eng: [
    "The app reads PDF, Word and PowerPoint with Docling, offline, with OCR and tables kept as Markdown, and plain-text formats with markitdown. The retrieval tests used pypdfium2 text, which is fast enough to compare settings.",
    "Docling took 52.7 s on this one page, most of it loading its layout and table models; per page it is far less. The lab measured about six minutes per 100-page report on CPU.",
    "The header rule tested: on a page over 8% digits, the lines above the first row of figures (64 tokens at most) lead every chunk cut from that page, inside the 256-token budget. 43,902 chunks became 44,773 (+2.0%).",
    "Planner page hit@10 went from 0.753 to 0.780 with the headers; the answers moved more than the retrieval did. Of the 14 fixed, 8 had the right page in the 5 chunks before and after.",
  ],
  toc: { flow: "The first step", compare: "Three readers", page: "One page, read three times", header: "Why the header row matters", finding: "What the header row bought", team: "A question for your team", eng: "For engineers" },
};

const fr: typeof en = {
  description: "Comment un PDF devient du texte, ce que trois lecteurs gardent d'un bilan, et pourquoi l'en-tête du tableau compte.",
  idea: "Avant de pouvoir chercher quoi que ce soit, un fichier doit devenir du texte. Le lecteur choisi décide de ce qui survit : tableaux, titres, pages scannées.",
  flowTitle: "La première étape",
  flowCaption: "Tout ce qui suit le lecteur travaille sur son texte. Ce qu'il perd, aucune étape suivante ne peut le rendre.",
  flow: { file: pair("Fichier", "PDF, Word, diapos"), reader: pair("Lecteur", "fichier en texte"), text: pair("Texte", "avec ou sans tableaux"), passages: pair("Passages", "leçon 2") },
  compareTitle: "Trois lecteurs",
  compareCaption: "Mesuré sur le rapport annuel 2018 de 3M, 160 pages. Le temps de Docling est la mesure du laboratoire sur CPU.",
  compare: {
    columns: ["Lecteur", "Sur un bilan", "Titres", "Pages scannées", "Temps"],
    rows: [
      ["pypdfium2", "Chaque ligne du tableau sur sa propre ligne. Les années n'apparaissent qu'une fois, en haut.", "Non", "Non", "0,9 s pour le rapport"],
      ["markitdown", "Le tableau se défait : les années et quelques lignes se retrouvent hors du tableau.", "Non", "Non", "33 s pour le rapport"],
      ["Docling", "Un seul tableau, avec les années dans sa ligne d'en-tête.", "Oui", "Oui, il les lit (OCR)", "Environ 6 min pour 100 pages"],
    ],
  },
  pageTitle: "Une page, lue trois fois",
  pageIntro: "Le haut du bilan 2018 de 3M, tel que chaque lecteur le transmet. Cherchez les années.",
  shotAlt: "Le bilan 2018 de 3M, page 58",
  shotCaption: "La page elle-même : le bilan consolidé de 3M, 2018 face à 2017.",
  savedTitles: { pypdfium2: "pypdfium2", markitdown: "markitdown", docling: "Docling" },
  savedSource: "Rapport annuel 2018 de 3M, page 58, lu le 24 octobre 2026 avec les réglages par défaut de chaque lecteur. Affiché jusqu'au total de l'actif circulant.",
  headerTitle: "Pourquoi la ligne d'en-tête compte",
  header: "Une page comme celle-ci est plus longue qu'un passage. Coupez-la, et les passages qui suivent le premier ne sont plus que des lignes de chiffres, sans année ni nom d'état financier : « Accounts payable 2,266 1,945 ». Lequel est 2018 ? Le modèle doit deviner.",
  findingTitle: "Ce qu'a rapporté la ligne d'en-tête",
  findingFigure: "70 → 82",
  findingText: "Remettre la ligne d'en-tête en haut de chaque passage découpé dans un état financier : 82 bonnes réponses sur 150 au lieu de 70, sans envoyer plus de texte au modèle.",
  findingSample: "FinanceBench : 150 questions sur 84 rapports annuels. Réponses de Qwen3-8B à partir de 5 passages, étape de planification active. 14 corrigées, 2 cassées.",
  teamQuestion: "Quel lecteur transforme nos documents en texte, et quelqu'un a-t-il regardé ce qu'il fait de nos tableaux ?",
  engIntro: "Ce que font les lecteurs, et ce qui a été testé.",
  eng: [
    "L'application lit les PDF, Word et PowerPoint avec Docling, hors ligne, avec OCR et tableaux gardés en Markdown, et les formats texte avec markitdown. Les tests de recherche utilisaient le texte de pypdfium2, assez rapide pour comparer des réglages.",
    "Docling a pris 52,7 s sur cette seule page, surtout pour charger ses modèles de mise en page et de tableaux ; par page, c'est bien moins. Le laboratoire a mesuré environ six minutes par rapport de 100 pages sur CPU.",
    "La règle testée : sur une page à plus de 8 % de chiffres, les lignes au-dessus de la première ligne de chiffres (64 tokens au plus) ouvrent chaque passage découpé dans cette page, à l'intérieur du budget de 256 tokens. 43 902 passages sont devenus 44 773 (+2,0 %).",
    "Le page hit@10 du planificateur est passé de 0,753 à 0,780 avec les en-têtes ; les réponses ont plus bougé que la recherche. Sur les 14 corrigées, 8 avaient la bonne page dans les 5 passages avant comme après.",
  ],
  toc: { flow: "La première étape", compare: "Trois lecteurs", page: "Une page, lue trois fois", header: "Pourquoi la ligne d'en-tête compte", finding: "Ce qu'a rapporté la ligne d'en-tête", team: "Une question pour votre équipe", eng: "Pour les ingénieurs" },
};

export const documents: Record<Locale, typeof en> = { en, fr };
