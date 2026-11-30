import type { Locale } from "./i18n/t";

export interface Section { title: string; text: string[] }
export interface PrivacyCopy {
  title: string;
  description: string;
  lead: string;
  logged: Section;
  never: Section;
  howLong: Section;
  others: Section;
  contact: Section;
}

/** The privacy page. What it says must match api/_lib: the hashed address, the trail's fields, 31 days, the counters, the totals. */
const en: PrivacyCopy = {
  title: "Privacy",
  description: "What this course site keeps when you run a live demo, why, and for how long.",
  lead: "I keep very little. This page says what, why and for how long.",
  logged: {
    title: "What I keep",
    text: [
      "Each time you run a live demo, I write one line in a security log: the time, which demo, whether it worked, your country, your browser family (Chrome, Edge, Firefox, Safari or other), whether you are on a phone, tablet or desktop, whether the site's key or your own key was used, and the size of what you sent.",
      "Your address is kept only as a code made with a secret key: the log alone gives no address, and I can match an address to its code only when I check for abuse. The same code counts your free runs for the day, a day in Pacific time.",
      "I keep the log for security: to spot abuse of the free demos. Only I read it, with a script on my own computer.",
      "I also keep daily totals: how many times the site was opened, and how many quizzes were finished with a low, middle or high score. They are plain numbers, with no address, browser or country, and I keep them as long as the site is online.",
    ],
  },
  never: {
    title: "What I never keep",
    text: [
      "Never your text, your file, your question, the answer or your key. Only the size of what you sent.",
      "No cookie, no tracking, and nothing about you stored in your browser.",
    ],
  },
  howLong: {
    title: "For how long",
    text: [
      "Each line of the log is deleted within 31 days.",
      "Your daily counter is deleted one hour after midnight in Pacific time, around 10 a.m. in Paris.",
    ],
  },
  others: {
    title: "What I do not control",
    text: [
      "The free demos run on the site's Gemini keys. Google's free tier may use what is sent to improve its products, so do not paste anything private.",
      "Vercel, which hosts the site, keeps its own request logs, with addresses, as its plan allows. Neither is in my hands.",
    ],
  },
  contact: {
    title: "Contact",
    text: ["Questions about this page? Write to yaghmo.belmir@gmail.com."],
  },
};

const fr: typeof en = {
  title: "Confidentialité",
  description: "Ce que ce site de cours garde quand vous lancez une démo en direct, pourquoi, et combien de temps.",
  lead: "Je garde très peu. Cette page dit quoi, pourquoi et combien de temps.",
  logged: {
    title: "Ce que je garde",
    text: [
      "Chaque fois que vous lancez une démo en direct, j'écris une ligne dans un journal de sécurité : l'heure, la démo, si elle a marché, votre pays, la famille de votre navigateur (Chrome, Edge, Firefox, Safari ou autre), si vous êtes sur un téléphone, une tablette ou un ordinateur, si la clé du site ou votre propre clé a servi, et la taille de ce que vous envoyez.",
      "Votre adresse n'est gardée que sous forme d'un code fabriqué avec une clé secrète : le journal seul ne donne aucune adresse, et je ne peux faire correspondre une adresse à son code que lorsque je vérifie un abus. Le même code compte vos essais gratuits du jour, un jour de l'heure du Pacifique.",
      "Je garde ce journal pour la sécurité : repérer les abus des démos gratuites. Je suis le seul à le lire, avec un script sur mon propre ordinateur.",
      "Je garde aussi des totaux par jour : combien de fois le site a été ouvert, et combien de quiz ont été finis avec un score bas, moyen ou haut. Ce sont de simples nombres, sans adresse, navigateur ni pays, et je les garde tant que le site est en ligne.",
    ],
  },
  never: {
    title: "Ce que je ne garde jamais",
    text: [
      "Jamais votre texte, votre fichier, votre question, la réponse ou votre clé. Seulement la taille de ce que vous envoyez.",
      "Aucun cookie, aucun suivi, et rien sur vous n'est stocké dans votre navigateur.",
    ],
  },
  howLong: {
    title: "Combien de temps",
    text: [
      "Chaque ligne du journal est effacée sous 31 jours.",
      "Votre compteur du jour est effacé une heure après minuit, heure du Pacifique, vers 10 h à Paris.",
    ],
  },
  others: {
    title: "Ce que je ne contrôle pas",
    text: [
      "Les démos gratuites tournent sur les clés Gemini du site. L'offre gratuite de Google peut utiliser ce qui est envoyé pour améliorer ses produits : ne collez rien de privé.",
      "Vercel, qui héberge le site, garde ses propres journaux de requêtes, avec les adresses, selon son offre. Ni l'un ni l'autre ne dépend de moi.",
    ],
  },
  contact: {
    title: "Contact",
    text: ["Une question sur cette page ? Écrivez à yaghmo.belmir@gmail.com."],
  },
};

export const privacy: Record<Locale, PrivacyCopy> = { en, fr };
