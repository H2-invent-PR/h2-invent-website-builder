import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Regressionstests für den geschützten Bereich (nginx + oauth2-proxy). Gefundene Lücken (2026-12-15):
//  1. map $uri: im auth_request-Unteraufruf ist $uri /oauth2/auth, allowed_groups war leer.
//  2. /protect/a/../b/: geprüft wurde a, ausgeliefert b.
const conf = fs.readFileSync(path.resolve(import.meta.dirname, "../../docker/nginx.conf"), "utf8");

/** Nachbau der Regel aus map "$protect_group:$uri" $protect_mismatch (PCRE (?P=pg) ≙ JS \k<pg>) */
const sameGroup = (group: string, uri: string) => /^(?<pg>[a-z0-9-]+):\/protect\/\k<pg>\//.test(`${group}:${uri}`);

describe("nginx /protect", () => {
  it("liest die Gruppe aus $request_uri, nicht aus $uri", () => {
    expect(conf).toMatch(/map \$request_uri \$protect_group \{/);
    expect(conf).not.toMatch(/map \$uri \$protect_group/);
  });
  it("übergibt die Gruppe an oauth2-proxy", () => {
    expect(conf).toContain("/oauth2/auth?allowed_groups=$protect_group");
  });
  it("prüft vor auth_request, ob Gruppe und normalisierter Pfad zusammenpassen", () => {
    const loc = conf.slice(conf.indexOf("location /protect/ {"));
    expect(loc.indexOf("if ($protect_mismatch)")).toBeGreaterThan(-1);
    expect(loc.indexOf("if ($protect_mismatch)")).toBeLessThan(loc.indexOf("auth_request /oauth2/auth;"));
    expect(conf).toContain('map "$protect_group:$uri" $protect_mismatch');
    expect(conf).toContain('"~^(?<pg>[a-z0-9-]+):/protect/(?P=pg)/"  0;');
  });
  it("Regel: nur gleiche Gruppe passt", () => {
    expect(sameGroup("partner", "/protect/partner/")).toBe(true);
    expect(sameGroup("partner", "/protect/partner/files/a.pdf")).toBe(true);
    // /protect/kunden/../partner/ → Rohgruppe kunden, normalisiert partner
    expect(sameGroup("kunden", "/protect/partner/")).toBe(false);
    expect(sameGroup("partner", "/protect/partner-intern/")).toBe(false);
    expect(sameGroup("-", "/protect/partner/")).toBe(false);
  });
  it("zeigt bei fehlender Gruppe die Seite „Kein Zugriff“ und leitet bei 401 zur Anmeldung", () => {
    expect(conf).toContain("error_page 403 /zugriff-verweigert/;");
    expect(conf).toContain("error_page 401 = @signin;");
  });
});
