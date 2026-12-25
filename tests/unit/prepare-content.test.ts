import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error JS-Modul ohne Typen
import { prepare } from "../../scripts/prepare-content.mjs";

const roots: string[] = [];

function workspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "builder-pdf-"));
  roots.push(root);
  const source = path.join(root, "source");
  const pub = path.join(root, "public");
  fs.mkdirSync(source, { recursive: true });
  return {
    source,
    pub,
    options: {
      out: path.relative(process.cwd(), path.join(root, ".content")),
      pub: path.relative(process.cwd(), pub),
    },
  };
}

async function write(root: string, rel: string, content: string) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe("prepare-content PDFs", () => {
  it("kopiert PDFs aus dem Content und entfernt veraltete PDF-Dateien", async () => {
    const { source, pub, options } = workspace();
    await write(source, "temp/agb/index.md", "## AGB\n");
    await write(source, "temp/agb/vertrag.pdf", "%PDF-1.4\nsynthetisch\n");
    await write(pub, "media/veraltet.pdf", "alt");
    await write(pub, "media/schluessel.asc", "synthetisch");
    await prepare(source, options);
    expect(fs.readFileSync(path.join(pub, "media", "vertrag.pdf"), "utf8")).toBe("%PDF-1.4\nsynthetisch\n");
    expect(fs.existsSync(path.join(pub, "media", "veraltet.pdf"))).toBe(false);
    expect(fs.existsSync(path.join(pub, "media", "schluessel.asc"))).toBe(true);
  });

  it("lehnt doppelte PDF-Dateinamen in öffentlichen Bereichen ab", async () => {
    const { source, options } = workspace();
    await write(source, "temp/a/gleich.pdf", "a");
    await write(source, "blog/b/gleich.pdf", "b");
    await expect(prepare(source, options)).rejects.toThrow(/Doppelter PDF-Dateiname/);
  });

  it("kopiert geschützte Downloads nicht nach public/media", async () => {
    const { source, pub, options } = workspace();
    await write(source, "protect/partner/files/intern.pdf", "intern");
    await prepare(source, options);
    expect(fs.existsSync(path.join(pub, "protect", "partner", "files", "intern.pdf"))).toBe(true);
    expect(fs.existsSync(path.join(pub, "media", "intern.pdf"))).toBe(false);
  });
});

describe("prepare-content Formulare", () => {
  it("prüft forms/*.yaml, schreibt forms.json und exportiert /forms/<id>.json", async () => {
    const { source, pub, options } = workspace();
    await write(source, "temp/x/index.md", "## X\n");
    await write(
      source,
      "forms/anfrage.yaml",
      "title: Anfrage\ndelivery:\n  mail: team\nsections:\n  - title: A\n    fields:\n      - { key: name, label: Name, type: text, required: true }\n",
    );
    await prepare(source, options);
    const out = path.join(process.cwd(), options.out);
    const forms = JSON.parse(fs.readFileSync(path.join(out, "forms.json"), "utf8"));
    expect(forms.anfrage.delivery).toEqual({ mail: "team", attachment: "none", confirmation: true });
    const pubDef = JSON.parse(fs.readFileSync(path.join(pub, "forms", "anfrage.json"), "utf8"));
    expect(pubDef.id).toBe("anfrage");
  });

  it("bricht bei fehlerhaften Formularen mit Datei und Grund ab", async () => {
    const { source, options } = workspace();
    await write(source, "forms/kaputt.yaml", "title: X\ndelivery:\n  mail: chef@firma.de\nsections: []\n");
    await write(source, "forms/tags.yaml", 'title: X\nfn: !!js/function "function(){}"\n');
    await expect(prepare(source, options)).rejects.toThrow(/forms\/kaputt\.yaml: delivery\.mail[\s\S]*tags/);
  });
});
