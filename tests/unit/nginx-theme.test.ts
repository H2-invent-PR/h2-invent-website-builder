import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Regressionstests für /api/theme/ (Theme-Konfigurator). Gefundener Fehler (2026-12-19): Absenden mit Logos
// endete mit 500, weil der auth_request-Unteraufruf die Body-Grenze des Servers (64k) prüfte (413).
const conf = fs.readFileSync(path.resolve(import.meta.dirname, "../../docker/nginx.conf"), "utf8");

/** Inhalt eines location-Blocks (ohne verschachtelte Blöcke) */
function block(head: string) {
  const start = conf.indexOf(head);
  expect(start).toBeGreaterThan(-1);
  return conf.slice(start, conf.indexOf("\n    }", start));
}
const toBytes = (v: string) => {
  const m = /^(\d+)([km]?)$/i.exec(v)!;
  return Number(m[1]) * ({ "": 1, k: 1024, m: 1024 * 1024 }[m[2]!.toLowerCase()] ?? 1);
};
const bodyLimit = (b: string) => toBytes(/client_max_body_size (\S+);/.exec(b)![1]!);

describe("nginx /api/theme/", () => {
  it("auth_request-Unteraufruf erlaubt mindestens so große Bodys wie die API", () => {
    const api = block("location /api/theme/ {");
    const auth = block("location = /oauth2/auth-email {");
    expect(bodyLimit(auth)).toBeGreaterThanOrEqual(bodyLimit(api));
    // Body geht nicht an oauth2-proxy
    expect(auth).toContain("proxy_pass_request_body off;");
  });
  it("Fehler von nginx kommen als JSON", () => {
    const api = block("location /api/theme/ {");
    for (const code of ["429", "413", "500", "502 504"])
      expect(api).toMatch(new RegExp(`error_page ${code} = @theme_`));
  });
});
