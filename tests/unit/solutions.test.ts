import { describe, expect, it } from "vitest";
import { SOLUTIONS, solution, solutionPath } from "@/lib/solutions";
import { CODE_ROUTES, PRODUCTS, SERVICES } from "@/site.config";
import manifest from "@/generated/images.json";

describe("Lösungsseiten", () => {
  it("haben eindeutige Slugs und stehen in CODE_ROUTES (Sitemap, Schutz vor temp-Kollisionen)", () => {
    const slugs = SOLUTIONS.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).not.toContain("meetling");
    for (const s of SOLUTIONS) expect(CODE_ROUTES).toContain(solutionPath(s.slug));
  });
  it("haben Titel und Beschreibung in sinnvoller Länge", () => {
    for (const s of SOLUTIONS) {
      expect(s.title.length, s.slug).toBeLessThanOrEqual(70);
      expect(s.description.length, s.slug).toBeGreaterThanOrEqual(120);
      expect(s.description.length, s.slug).toBeLessThanOrEqual(160);
      expect(s.features.length, s.slug).toBeGreaterThanOrEqual(3);
      expect(s.facts, s.slug).toHaveLength(4);
    }
  });
  it("nutzen nur vorhandene Bilder und Logos", () => {
    const m = manifest as Record<string, unknown>;
    for (const s of SOLUTIONS) {
      expect(m[s.image.name], s.image.name).toBeDefined();
      if (s.highlight) expect(m[s.highlight.image.name], s.highlight.image.name).toBeDefined();
      if (s.logo) expect(m[`logo:${s.logo.name}`], s.logo.name).toBeDefined();
    }
  });
  it("Menü verlinkt auf die Lösungsseiten", () => {
    for (const x of [...PRODUCTS, ...SERVICES]) expect(x.href.startsWith("/loesungen/"), x.href).toBe(true);
    expect(solution("keycloak")?.name).toBe("Keycloak");
    expect(solution("gibt-es-nicht")).toBeUndefined();
  });
});
