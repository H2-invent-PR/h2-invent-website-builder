import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fetchVersion, main, parseTag, pickVersion, repos } from "../../scripts/fetch-versions.mjs";
import { DEFAULT_VERSIONS, formatVersion, productVersions } from "../../src/lib/versions";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("parseTag", () => {
  it("liest Major, Minor und Patch, mit und ohne v", () => {
    expect(parseTag("v1.5.3")).toEqual([1, 5, 3]);
    expect(parseTag("2.10")).toEqual([2, 10, 0]);
    expect(parseTag("1.3.8-4")).toEqual([1, 3, 8]);
  });
  it("lehnt Vorabversionen und andere Namen ab", () => {
    expect(parseTag("1.6.0-rc1")).toBeUndefined();
    expect(parseTag("latest")).toBeUndefined();
    expect(parseTag(undefined)).toBeUndefined();
  });
});

describe("repos", () => {
  it("nutzt Standard-Repos und erlaubt gültige Überschreibungen", () => {
    expect(repos({})).toEqual({ meetling: "H2-invent/jitsi-admin", skib: "H2-invent/skib-unsere-schulkindbetreuung" });
    expect(repos({ VERSION_REPO_SKIB: "org/skib", VERSION_REPO_MEETLING: "kein repo" }).skib).toBe("org/skib");
    expect(repos({ VERSION_REPO_MEETLING: "kein repo" }).meetling).toBe("H2-invent/jitsi-admin");
  });
});

describe("pickVersion", () => {
  it("nimmt die höchste stabile Version, ohne Patch, mit Datum des x.y.0-Releases", () => {
    const v = pickVersion([
      { tag_name: "1.6.0-beta", prerelease: true, published_at: "2026-11-01T00:00:00Z" },
      { tag_name: "1.7.0", draft: true },
      { tag_name: "v1.5.2", published_at: "2026-10-20T08:00:00Z" },
      { tag_name: "v1.5.0", published_at: "2026-09-14T08:00:00Z" },
      { tag_name: "v1.4.9", published_at: "2026-08-01T08:00:00Z" },
      { tag_name: "v1.10.0" },
    ]);
    expect(v).toEqual({ version: "1.10" });
    expect(
      pickVersion([
        { tag_name: "v1.5.2", published_at: "2026-10-20T08:00:00Z" },
        { tag_name: "v1.5.0", published_at: "2026-09-14T08:00:00Z" },
      ]),
    ).toEqual({
      version: "1.5",
      date: "2026-09-14",
    });
  });
  it("arbeitet auch mit Tags ohne Datum", () => {
    expect(pickVersion([{ name: "v3.2.1" }, { name: "v3.1.0" }])).toEqual({ version: "3.2" });
  });
  it("gibt undefined ohne passende Einträge", () => {
    expect(pickVersion([])).toBeUndefined();
    expect(pickVersion({ message: "Not Found" })).toBeUndefined();
  });
});

describe("fetchVersion", () => {
  it("nutzt Releases und sendet den Token", async () => {
    const f = vi.fn(async () => json([{ tag_name: "v2.3.4", published_at: "2026-05-02T00:00:00Z" }]));
    expect(await fetchVersion("org/repo", { GITHUB_TOKEN: "test-token" }, f)).toEqual({
      version: "2.3",
      date: "2026-05-02",
    });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/repos/org/repo/releases?per_page=50");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer test-token");
  });
  it("versucht es bei ungültigem Token ohne Token", async () => {
    const f = vi.fn(async (_u: string, init: RequestInit) =>
      (init.headers as Record<string, string>).authorization ? json({}, 401) : json([{ tag_name: "1.2.3" }]),
    );
    expect(await fetchVersion("org/repo", { GITHUB_TOKEN: "abgelaufen" }, f as unknown as typeof fetch)).toEqual({
      version: "1.2",
    });
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("fällt ohne Releases auf Tags zurück", async () => {
    const f = vi.fn(async (u: string) => (u.includes("/releases") ? json([]) : json([{ name: "4.1.0" }])));
    expect(await fetchVersion("org/repo", {}, f as unknown as typeof fetch)).toEqual({ version: "4.1" });
  });
  it("wirft bei HTTP-Fehlern", async () => {
    await expect(fetchVersion("org/repo", {}, async () => json({}, 403))).rejects.toThrow("HTTP 403");
  });
});

describe("main und productVersions", () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "versions-"));

  it("schreibt versions.json und behält bei Fehlern den alten Wert", async () => {
    const root = tmp();
    fs.mkdirSync(path.join(root, ".content"));
    fs.writeFileSync(path.join(root, ".content", "versions.json"), JSON.stringify({ skib: { version: "9.9" } }));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    const f = async (u: string) =>
      u.includes("jitsi-admin") ? json([{ tag_name: "v1.6.1", published_at: "2026-12-01T00:00:00Z" }]) : json({}, 500);
    const r = await main({}, f as typeof fetch, root);
    expect(r).toEqual({ meetling: { version: "1.6", date: "2026-12-01" }, skib: { version: "9.9" } });
    expect(productVersions(path.join(root, ".content"))).toEqual(r);
  });

  it("überspringt den Abruf mit SKIP_VERSION_FETCH", async () => {
    const root = tmp();
    const f = vi.fn();
    vi.spyOn(console, "log").mockImplementation(() => {});
    expect(await main({ SKIP_VERSION_FETCH: "true" }, f as unknown as typeof fetch, root)).toEqual({});
    expect(f).not.toHaveBeenCalled();
  });

  it("nutzt Standardwerte bei fehlender oder ungültiger Datei", () => {
    const root = tmp();
    expect(productVersions(root)).toEqual(DEFAULT_VERSIONS);
    fs.writeFileSync(
      path.join(root, "versions.json"),
      JSON.stringify({ meetling: { version: "1.5.3" }, skib: { version: "2.0", date: "x" } }),
    );
    expect(productVersions(root)).toEqual({ meetling: DEFAULT_VERSIONS.meetling, skib: { version: "2.0" } });
  });
});

describe("formatVersion", () => {
  it("zeigt Version mit Monat und Jahr", () => {
    expect(formatVersion({ version: "1.5", date: "2026-09-14" })).toBe("1.5, September 2026");
    expect(formatVersion({ version: "2.0" })).toBe("2.0");
  });
});
