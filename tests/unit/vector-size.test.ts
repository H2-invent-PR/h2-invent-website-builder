import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error -- Build-Skript ohne Typen
import { vectorSize } from "../../scripts/prepare-content.mjs";

// Gefundener Fehler (2026-12-21): SVG-Titelbilder (Keycloak-CVE, Univention Summit) hatten kein width/height
const write = async (name: string, content: string) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "svg-"));
  const file = path.join(dir, name);
  await fs.writeFile(file, content);
  return file;
};

describe("vectorSize", () => {
  it("liest width/height aus dem svg-Tag", async () => {
    const f = await write(
      "a.svg",
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="576" viewBox="0 0 10 10"/>',
    );
    expect(await vectorSize(f, ".svg")).toEqual({ width: 1024, height: 576 });
  });
  it("nimmt viewBox, wenn width/height fehlen, und ergänzt fehlende Seite im Verhältnis", async () => {
    const f = await write("b.svg", "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900'><rect/></svg>");
    expect(await vectorSize(f, ".svg")).toEqual({ width: 1600, height: 900 });
    const g = await write("c.svg", '<svg width="800px" viewBox="0,0,1600,900"></svg>');
    expect(await vectorSize(g, ".svg")).toEqual({ width: 800, height: 450 });
  });
  it("Prozentangaben zählen nicht, dann viewBox", async () => {
    const f = await write("d.svg", '<svg width="100%" height="100%" viewBox="0 0 300 200"></svg>');
    expect(await vectorSize(f, ".svg")).toEqual({ width: 300, height: 200 });
  });
  it("ohne Maße 0 (Build bricht dann mit klarer Meldung ab)", async () => {
    const f = await write("e.svg", "<svg></svg>");
    expect(await vectorSize(f, ".svg")).toEqual({ width: 0, height: 0 });
  });
});
