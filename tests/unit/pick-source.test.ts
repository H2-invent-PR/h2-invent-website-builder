import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error JS-Modul ohne Typen
import { pickSource } from "../../scripts/prepare-content.mjs";

const root = () => fs.mkdtempSync(path.join(os.tmpdir(), "builder-"));

describe("pickSource", () => {
  it("nimmt CONTENT_DIR", async () => {
    expect(await pickSource({ CONTENT_DIR: "/tmp/x" }, root())).toBe("/tmp/x");
  });
  it("nimmt ./content, sobald ein Bereich vorhanden ist (nicht nur blog)", async () => {
    const r = root();
    fs.mkdirSync(path.join(r, "content", "temp"), { recursive: true });
    expect(await pickSource({}, r)).toBe(path.join(r, "content"));
  });
  it("fällt ohne Inhalte auf content-sample zurück", async () => {
    const r = root();
    expect(await pickSource({}, r)).toBe(path.join(r, "content-sample"));
  });
  it("bricht mit REQUIRE_CONTENT=true ab statt Beispielinhalte zu nehmen", async () => {
    await expect(pickSource({ REQUIRE_CONTENT: "true" }, root())).rejects.toThrow(/CONTENT_REPO/);
  });
});
