export type Locale = "en" | "fr";

export const strings: Record<Locale, Record<string, string>> = {
  en: {
    "site.title": "RAG, measured",
    "site.tagline": "A free course on how AI search over your documents works, and how to check it.",
    "nav.lessons": "Lessons",
    "nav.onThisPage": "On this page",
    "nav.prev": "Previous",
    "nav.next": "Next",
  },
  fr: {
    "site.title": "RAG, mesuré",
    "site.tagline": "Un cours gratuit sur le fonctionnement de la recherche IA dans vos documents, et comment la vérifier.",
    "nav.lessons": "Leçons",
    "nav.onThisPage": "Sur cette page",
    "nav.prev": "Précédent",
    "nav.next": "Suivant",
  },
};
