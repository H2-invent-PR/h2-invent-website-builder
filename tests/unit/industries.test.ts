import { describe, expect, it } from "vitest";
import manifest from "@/generated/images.json";
import { INDUSTRIES, industry, industryPath } from "@/lib/industries";
import { SOLUTIONS } from "@/lib/solutions";
import { CODE_ROUTES, PRODUCTS } from "@/site.config";

describe("Branchenseiten", () => {
  it("stehen in CODE_ROUTES (Sitemap)", () => {
    for (const x of INDUSTRIES) expect(CODE_ROUTES).toContain(industryPath(x.slug));
    expect(CODE_ROUTES.filter((r) => /^\/branchen\/.+/.test(r))).toHaveLength(INDUSTRIES.length);
    expect(industry("kommunen")?.name).toBe("Kommunen");
    expect(industry("gibt-es-nicht")).toBeUndefined();
  });
  it("nennen die Branche in der H1 und nutzen vorhandene Bilder", () => {
    for (const x of INDUSTRIES) {
      expect(x.heroTitle.startsWith(x.name), x.slug).toBe(true);
      expect((manifest as Record<string, unknown>)[x.image.name], x.image.name).toBeDefined();
    }
  });
});

describe("Lösungsseiten", () => {
  it("nennen das Produkt oder die Lösung am Anfang der H1", () => {
    for (const s of SOLUTIONS) {
      const names = [s.name, ...(s.slug === "skib" ? ["SKiB"] : [])];
      expect(
        names.some((n) => s.heroTitle.startsWith(n)),
        `${s.slug}: ${s.heroTitle}`,
      ).toBe(true);
    }
    expect(PRODUCTS.map((p) => p.slug)).toContain("meetling");
  });
});
