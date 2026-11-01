import type { Locale } from "./i18n/t";

/** One question: four options, `answer` is the index of the right one, `lesson` is where it is taught. */
export interface Question { lesson: string; q: string; options: string[]; answer: number; why: string }

interface Copy {
  description: string; idea: string; toc: { quiz: string }; quizTitle: string;
  questionOf: (n: number, total: number) => string;
  right: string; wrong: string; next: string; seeScore: string; again: string;
  scoreOf: (n: number, total: number) => string;
  missed: string; startLessons: string;
  /** high is shown as a stream: the fake rejection first, then the real verdict */
  tiers: { low: string; mid: string; highRejection: string; highTurn: string };
  questions: Question[];
}

/** Copy for the closing quiz. Every figure in a question comes from the lesson it points back to. */
const en: Copy = {
  description: "Nine questions, one per lesson, to check that the course landed.",
  idea: "Nine questions, one for each lesson. You get the answer and the reason after every pick, and a score at the end.",
  toc: { quiz: "The quiz" },
  quizTitle: "Nine questions",
  questionOf: (n, total) => `Question ${n} of ${total}`,
  right: "Right.",
  wrong: "Not quite.",
  next: "Next question",
  seeScore: "See my score",
  again: "Try again",
  scoreOf: (n, total) => `${n} out of ${total}`,
  missed: "Lessons for the ones you missed:",
  startLessons: "Start with the first lesson",
  tiers: {
    low: "That is under 20%. I think you started with the wrong order: you are supposed to read the lessons first, then take the quiz.",
    mid: "Good. Most of it landed, and the rest is one lesson away.",
    highRejection: "Thank you for taking our quiz. After careful review of your answers, we regret to inform you that we have decided to go with other candidates.",
    highTurn: "Just kidding. Good job, you know how RAG works.",
  },
  questions: [
    {
      lesson: "what-is-rag", q: "What does RAG do?",
      options: [
        "It retrains the model on your documents so it remembers them.",
        "It finds the right pages in your documents first, then lets the model answer from them.",
        "It makes the model faster by shortening its answers.",
        "It checks the model's answers against the internet.",
      ],
      answer: 1, why: "The search comes first and the model answers from what it found, with the source. The model itself is not changed.",
    },
    {
      lesson: "documents", q: "Why does the reader that turns a PDF into text matter?",
      options: [
        "It decides what survives: tables, headings, scanned pages.",
        "It only changes how fast the file loads.",
        "It chooses which model writes the answer.",
        "It does not matter, text is text.",
      ],
      answer: 0, why: "Whatever the reader loses never reaches the search. Putting a table's header row back at the top of each passage took one run from 70 right answers to 82.",
    },
    {
      lesson: "chunks", q: "A report is cut into passages. Which small change helped the search find the right report?",
      options: [
        "Making every passage twice as long.",
        "Removing the numbers from the passages.",
        "Writing the report's name at the top of every passage.",
        "Cutting at random places.",
      ],
      answer: 2, why: "Many passages from different reports look alike. With the name on top, the right report was among the first 5 results for 85 questions in 100, against 71.",
    },
    {
      lesson: "embeddings", q: "What is an embedding?",
      options: [
        "A summary of the text in one sentence.",
        "A compressed copy of the file.",
        "A list of keywords taken from the text.",
        "A list of numbers that lets a computer measure how close two meanings are.",
      ],
      answer: 3, why: "Two texts with close meanings get close numbers, even when they share no word.",
    },
    {
      lesson: "search", q: "Searching by keywords alone, or by meaning: which found the right page more often?",
      options: [
        "Meaning: 47 questions in 100, against 15 for keywords.",
        "Keywords: they found it every time.",
        "Both found it for exactly the same questions.",
        "Neither found it for more than 5 questions.",
      ],
      answer: 0, why: "People rarely type the words the report uses. Mixing both can still help, which is why the weight between them is a choice to make.",
    },
    {
      lesson: "query", q: "Why prepare the question before the search?",
      options: [
        "To translate it into English.",
        "Because what people type is often a poor search: a follow-up leans on the conversation, a message can hold two questions.",
        "To make the question shorter, always.",
        "To hide the question from the model.",
      ],
      answer: 1, why: "One short model call can fix that. Rewriting follow-ups raised their score from 0.27 to 0.36 out of 1.",
    },
    {
      lesson: "reranking", q: "What does reranking do?",
      options: [
        "It adds more passages to the search results.",
        "It deletes the passages the model does not need.",
        "It puts the passage that answers the question first, so the model can read fewer.",
        "It rewrites the passages.",
      ],
      answer: 2, why: "With a good order, 3 passages were enough: 58 right answers in 100 and 39% less for the model to read.",
    },
    {
      lesson: "answer", q: "The right page was among the passages for 62 questions in 100, and the answer was right for 47. What does that tell you?",
      options: [
        "The search is broken.",
        "Finding the document and writing the right answer are two different things, so measure both.",
        "The model should be retrained.",
        "The questions were too easy.",
      ],
      answer: 1, why: "Fifteen questions had the right page in front of the model and still got a wrong answer. A check on the search alone would have missed them.",
    },
    {
      lesson: "measure", q: "The same answers were judged three ways and the score moved. What does that show?",
      options: [
        "A score is only as good as the check behind it.",
        "The answers changed between runs.",
        "LLM judges are always right.",
        "Scores do not matter.",
      ],
      answer: 0, why: "Change the check and the number moves, even when the answers stay the same. Say which check produced a number before you trust it.",
    },
  ],
};

const fr: Copy = {
  description: "Neuf questions, une par leçon, pour vérifier que le cours est passé.",
  idea: "Neuf questions, une pour chaque leçon. Après chaque choix, vous voyez la réponse et sa raison, puis votre score à la fin.",
  toc: { quiz: "Le quiz" },
  quizTitle: "Neuf questions",
  questionOf: (n, total) => `Question ${n} sur ${total}`,
  right: "Juste.",
  wrong: "Pas tout à fait.",
  next: "Question suivante",
  seeScore: "Voir mon score",
  again: "Recommencer",
  scoreOf: (n, total) => `${n} sur ${total}`,
  missed: "Les leçons des questions manquées :",
  startLessons: "Commencer par la première leçon",
  tiers: {
    low: "C'est moins de 20 %. Je crois que vous avez commencé dans le mauvais ordre : on lit d'abord les leçons, puis on passe le quiz.",
    mid: "Bien. L'essentiel est passé, et le reste est à une leçon d'ici.",
    highRejection: "Merci d'avoir passé notre quiz. Après examen attentif de vos réponses, nous avons le regret de vous informer que nous avons retenu d'autres candidatures.",
    highTurn: "Je plaisante. Bravo, vous savez comment fonctionne le RAG.",
  },
  questions: [
    {
      lesson: "what-is-rag", q: "Que fait le RAG ?",
      options: [
        "Il réentraîne le modèle sur vos documents pour qu'il s'en souvienne.",
        "Il cherche d'abord les bonnes pages dans vos documents, puis le modèle répond à partir d'elles.",
        "Il accélère le modèle en raccourcissant ses réponses.",
        "Il vérifie les réponses du modèle sur internet.",
      ],
      answer: 1, why: "La recherche passe en premier et le modèle répond à partir de ce qu'elle a trouvé, en citant la source. Le modèle lui-même ne change pas.",
    },
    {
      lesson: "documents", q: "Pourquoi le lecteur qui transforme un PDF en texte compte-t-il ?",
      options: [
        "Il décide de ce qui survit : tableaux, titres, pages scannées.",
        "Il change seulement la vitesse de chargement du fichier.",
        "Il choisit quel modèle écrit la réponse.",
        "Il ne compte pas, un texte est un texte.",
      ],
      answer: 0, why: "Ce que le lecteur perd n'arrive jamais à la recherche. Remettre la ligne d'en-tête d'un tableau en haut de chaque passage a fait passer un essai de 70 à 82 réponses justes.",
    },
    {
      lesson: "chunks", q: "Un rapport est découpé en passages. Quel petit changement a aidé la recherche à trouver le bon rapport ?",
      options: [
        "Rendre chaque passage deux fois plus long.",
        "Retirer les chiffres des passages.",
        "Écrire le nom du rapport en haut de chaque passage.",
        "Couper à des endroits au hasard.",
      ],
      answer: 2, why: "Beaucoup de passages de rapports différents se ressemblent. Avec le nom en haut, le bon rapport figurait parmi les 5 premiers résultats pour 85 questions sur 100, contre 71.",
    },
    {
      lesson: "embeddings", q: "Qu'est-ce qu'un embedding ?",
      options: [
        "Un résumé du texte en une phrase.",
        "Une copie compressée du fichier.",
        "Une liste de mots-clés tirés du texte.",
        "Une liste de nombres qui permet à un ordinateur de mesurer la proximité de deux sens.",
      ],
      answer: 3, why: "Deux textes de sens proche reçoivent des nombres proches, même s'ils n'ont aucun mot en commun.",
    },
    {
      lesson: "search", q: "Chercher par mots-clés seuls ou par le sens : lequel a trouvé la bonne page le plus souvent ?",
      options: [
        "Le sens : 47 questions sur 100, contre 15 pour les mots-clés.",
        "Les mots-clés : ils l'ont trouvée à chaque fois.",
        "Les deux l'ont trouvée pour exactement les mêmes questions.",
        "Aucun des deux ne l'a trouvée pour plus de 5 questions.",
      ],
      answer: 0, why: "On tape rarement les mots que le rapport emploie. Mêler les deux peut aider encore, d'où le poids entre eux, qui est un choix à faire.",
    },
    {
      lesson: "query", q: "Pourquoi préparer la question avant la recherche ?",
      options: [
        "Pour la traduire en anglais.",
        "Parce que ce que les gens tapent est souvent une mauvaise recherche : une relance s'appuie sur la conversation, un message peut contenir deux questions.",
        "Pour raccourcir la question, toujours.",
        "Pour cacher la question au modèle.",
      ],
      answer: 1, why: "Un court appel au modèle suffit à corriger cela. Réécrire les relances a fait passer leur score de 0,27 à 0,36 sur 1.",
    },
    {
      lesson: "reranking", q: "Que fait le reranking ?",
      options: [
        "Il ajoute des passages aux résultats de la recherche.",
        "Il supprime les passages dont le modèle n'a pas besoin.",
        "Il met en premier le passage qui répond à la question, pour que le modèle en lise moins.",
        "Il réécrit les passages.",
      ],
      answer: 2, why: "Avec un bon ordre, 3 passages suffisaient : 58 réponses justes sur 100 et 39 % de lecture en moins pour le modèle.",
    },
    {
      lesson: "answer", q: "La bonne page figurait parmi les passages pour 62 questions sur 100, et la réponse était juste pour 47. Que cela dit-il ?",
      options: [
        "La recherche est cassée.",
        "Trouver le document et écrire la bonne réponse sont deux choses différentes, donc il faut mesurer les deux.",
        "Il faut réentraîner le modèle.",
        "Les questions étaient trop faciles.",
      ],
      answer: 1, why: "Quinze questions avaient la bonne page sous les yeux du modèle et ont eu une mauvaise réponse. Une vérification de la seule recherche les aurait ratées.",
    },
    {
      lesson: "measure", q: "Les mêmes réponses ont été jugées de trois façons et le score a bougé. Que montre-t-il ?",
      options: [
        "Un score ne vaut que ce que vaut la vérification derrière lui.",
        "Les réponses ont changé d'un essai à l'autre.",
        "Les juges LLM ont toujours raison.",
        "Les scores n'ont pas d'importance.",
      ],
      answer: 0, why: "Changez la vérification et le nombre bouge, même quand les réponses restent les mêmes. Dites quelle vérification a produit un nombre avant de lui faire confiance.",
    },
  ],
};

export const quiz: Record<Locale, Copy> = { en, fr };
