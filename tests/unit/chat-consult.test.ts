import { describe, expect, it } from "vitest";
import { CONSULT_AFTER, CONSULT_LINK, shouldOfferConsult } from "@/components/Chat";

const u = { role: "user" as const };
const a = { role: "assistant" as const };

describe("Beratungs-Button im Chat", () => {
  it("erscheint erst ab der vierten Frage", () => {
    expect(CONSULT_AFTER).toBe(4);
    expect(shouldOfferConsult([a, u, a, u, a, u, a])).toBe(false);
    expect(shouldOfferConsult([a, u, a, u, a, u, a, u, a])).toBe(true);
  });
  it("bleibt danach nach jeder Antwort", () => {
    expect(shouldOfferConsult([a, u, a, u, a, u, a, u, a, u, a])).toBe(true);
  });
  it("nicht, solange die Antwort noch aussteht", () => {
    expect(shouldOfferConsult([a, u, a, u, a, u, a, u])).toBe(false);
  });
  it("führt zur Kontaktseite", () => {
    expect(CONSULT_LINK).toEqual({ label: "Mehr Informationen in der Beratung", href: "/kontakt/" });
  });
});
