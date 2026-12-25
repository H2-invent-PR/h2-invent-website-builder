/* eslint-disable no-restricted-syntax -- Farbwerte sind Testdaten */
import { describe, expect, it } from "vitest";
import { checkField, toHex, type FormField } from "@/lib/forms";

// Prüfung im Browser (nur Hilfe; verbindlich prüft der Formular-Dienst). Synthetische Werte.
const f = (type: FormField["type"], extra: Partial<FormField> = {}): FormField => ({
  key: "k",
  label: "K",
  type,
  ...extra,
});

describe("checkField", () => {
  it("leere Werte und Checkboxen sind hier kein Fehler", () => {
    expect(checkField(f("text"), undefined)).toBe("");
    expect(checkField(f("text"), "")).toBe("");
    expect(checkField(f("bool"), true)).toBe("");
  });
  it("prüft jeden Feldtyp", () => {
    const cases: [FormField, string, boolean][] = [
      [f("text", { max: 3 }), "abcd", false],
      [f("text"), "abc", true],
      [f("textarea", { max: 5 }), "123456", false],
      [f("textarea"), "a\nb", true],
      [f("email"), "a@b.de", true],
      [f("email"), "kein", false],
      [f("url"), "https://example.org/x", true],
      [f("url"), "http://example.org", false],
      [f("href"), "mailto:a@b.de", true],
      [f("href"), "https://example.org", true],
      [f("href"), "ftp://x", false],
      [f("color"), "abc", true],
      [f("color"), "rot", false],
      [f("phone"), "+49 7621 123", true],
      [f("phone"), "abc", false],
      [f("serverId"), "srv-1.a_b", true],
      [f("serverId"), "a b", false],
      [f("select", { options: [{ value: "a", label: "A" }] }), "a", true],
      [f("select", { options: [{ value: "a", label: "A" }] }), "b", false],
      [f("number", { min: 1, max: 10 }), "5", true],
      [f("number", { min: 1, max: 10 }), "0", false],
      [f("number", { min: 1, max: 10 }), "11", false],
      [f("number"), "zwölf", false],
    ];
    for (const [field, value, ok] of cases) expect(checkField(field, value) === "", `${field.type} ${value}`).toBe(ok);
  });
});

describe("toHex", () => {
  it("normalisiert Hex-Farben", () => {
    expect(toHex("ABC")).toBe("#aabbcc");
    expect(toHex(" #1D3557 ")).toBe("#1d3557");
    expect(toHex("rot")).toBeUndefined();
    expect(toHex(3)).toBeUndefined();
  });
});
