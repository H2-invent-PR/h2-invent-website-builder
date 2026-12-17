/**
 * Fragen und Antworten für Seiten: sichtbar als Block (QuestionsAnswers) und als FAQPage-JSON-LD.
 * Antworten sind reiner Text; `list` ergänzt eine Aufzählung (sichtbar als <ul>, im JSON-LD angehängt).
 */
export type Question = { q: string; a: string; list?: readonly string[] };

/** Text einer Antwort für strukturierte Daten und Exporte */
export function answerText(x: Question): string {
  return x.list?.length ? `${x.a} ${x.list.map((l) => `${l.replace(/[.]$/, "")}.`).join(" ")}` : x.a;
}

/** FAQPage-Knoten für den JSON-LD-Graphen */
export function faqPageNode(pageUrl: string, items: readonly Question[]) {
  return {
    "@type": "FAQPage",
    "@id": `${pageUrl}#fragen`,
    url: pageUrl,
    inLanguage: "de-DE",
    mainEntity: items.map((x) => ({
      "@type": "Question",
      name: x.q,
      acceptedAnswer: { "@type": "Answer", text: answerText(x) },
    })),
  };
}
