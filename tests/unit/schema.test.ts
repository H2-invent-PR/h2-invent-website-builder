import { describe, expect, it } from "vitest";
import { baseSchema, protectExtra, splitExtra, tempExtra } from "@/lib/schema";
import { DESC } from "./helpers";

const ok = { title: "Testbeitrag", description: DESC, date: "2026-01-02" };

describe("baseSchema", () => {
  it("akzeptiert Pflichtfelder", () => expect(baseSchema.safeParse(ok).success).toBe(true));
  it("normalisiert Date-Objekte auf JJJJ-MM-TT", () => {
    const r = baseSchema.parse({ ...ok, date: new Date("2026-03-04T00:00:00Z") });
    expect(r.date).toBe("2026-03-04");
  });
  it("lehnt zu kurze description ab", () => {
    const r = baseSchema.safeParse({ ...ok, description: "zu kurz" });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain("140 bis 160");
  });
  it("lehnt falsches Datumsformat ab", () =>
    expect(baseSchema.safeParse({ ...ok, date: "02.01.2026" }).success).toBe(false));
  it("lehnt unbekannte Felder ab", () => expect(baseSchema.safeParse({ ...ok, foo: 1 }).success).toBe(false));
  it("verlangt imageAlt zu image", () => {
    const r = baseSchema.safeParse({ ...ok, image: "./a.jpg" });
    expect(r.error?.issues[0]?.path).toEqual(["imageAlt"]);
  });
  it("verlangt previewAlt zu preview", () => {
    const r = baseSchema.safeParse({ ...ok, preview: "./a.jpg" });
    expect(r.error?.issues[0]?.path).toEqual(["previewAlt"]);
  });
  it("lehnt Bildpfade außerhalb des Ordners ab", () => {
    expect(baseSchema.safeParse({ ...ok, image: "../x.jpg", imageAlt: "Alt" }).success).toBe(false);
    expect(baseSchema.safeParse({ ...ok, image: "https://example.org/x.jpg", imageAlt: "Alt" }).success).toBe(false);
  });
  it("prüft related", () => {
    expect(baseSchema.safeParse({ ...ok, related: ["blog/a-b"] }).success).toBe(true);
    expect(baseSchema.safeParse({ ...ok, related: ["temp/a"] }).success).toBe(false);
  });
});

describe("tempExtra und protectExtra", () => {
  it("prüft url", () => {
    expect(tempExtra.safeParse({ url: "/impressum" }).success).toBe(true);
    expect(tempExtra.safeParse({ url: "impressum" }).success).toBe(false);
    expect(tempExtra.safeParse({ url: "/a/../b" }).success).toBe(false);
  });
  it("verlangt robots noindex", () => {
    expect(protectExtra.safeParse({ robots: "noindex" }).success).toBe(true);
    expect(protectExtra.safeParse({}).success).toBe(false);
  });
  it("splitExtra trennt Felder", () => {
    expect(splitExtra({ title: "a", url: "/b" }, ["url"])).toEqual({ base: { title: "a" }, extra: { url: "/b" } });
  });
});
