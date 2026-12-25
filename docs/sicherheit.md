# Sicherheit

## Content-Security-Policy

Zwei Richtlinien gelten gleichzeitig (der Browser nimmt die Schnittmenge):

- **Pro Seite als `<meta>`** (aus `scripts/postbuild.mjs`): `script-src 'self'` plus SHA-256-Hashes genau der
  Inline-Skripte dieser Seite, dazu `default-src`, `img-src`, `font-src`, `connect-src` jeweils `'self'`.
- **Als Header von nginx** (`docker/security-headers.conf`): `frame-ancestors 'none'`, `base-uri`, `object-src`,
  `form-action`, `upgrade-insecure-requests`. Hier steht bewusst kein `script-src`, sonst würden die Hashes nicht greifen.

Bewusste Ausnahme: `style-src 'self' 'unsafe-inline'`. React setzt Inline-Styles und Next schreibt das CSS inline
in die Seite; Styles können kein JavaScript ausführen. Für Skripte gibt es kein `unsafe-inline`.

## Weitere Header

HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` (Kamera, Mikrofon, Ort aus),
`Cross-Origin-Opener-Policy`, `X-Frame-Options: DENY`. `/protect` zusätzlich `Cache-Control: private, no-store`
und `X-Robots-Tag: noindex`.

## Geschützter Bereich

- Zugriff nur über oauth2-proxy (Keycloak, PKCE). Die Gruppe kommt aus `$request_uri`; weicht sie von der Gruppe im
  normalisierten Pfad ab (`..`, `%2e%2e`, `//`), antwortet nginx mit 404. Ist oauth2-proxy nicht erreichbar, bleibt
  der Bereich gesperrt.
- `/protect` erscheint nicht in Sitemap, Suche, `llms.txt` und Chat-Quellen.
- Behobene Lücken (2026-12-15): Die Gruppe wurde aus `$uri` gelesen und war im `auth_request` leer, jede
  angemeldete Person kam in jeden Bereich. Über `/protect/a/../b/` kamen Mitglieder von `a` an Inhalte von `b`.

## Formulare

- Definitionen aus dem Content-Repo sind fremde Eingabe: nur bekannte Eigenschaften, feste Feldtypen und Grenzen,
  Empfänger und Webhooks nur als Schlüssel (Adressen, URLs und Secrets nur in der Umgebung des Dienstes).
  Geprüft beim Build und im Dienst mit demselben Code (`form-service/src/definition.mjs`).
- Senden nur nach Anmeldung (oauth2-proxy). nginx überschreibt den E-Mail-Header des Browsers; der Formular-Dienst
  antwortet nur mit gültigem `X-Form-Gateway` (Secret, nur nginx), dazu NetworkPolicy.
- Dateien nur PNG, JPEG, PDF, Typ aus den ersten Bytes, Größe begrenzt. Webhooks nur `https`, signiert (HMAC-SHA256).
- Modul `meetling-theme`: Freischaltung aus `zugriff.json` (Forgejo, nur lesen), keine Repo-Inhalte an den Browser.
  Details: [formulare.md](formulare.md).

## Inhalte als fremde Eingabe

- Rohes HTML im Markdown wird nicht übernommen.
- Bilder nur lokal (`./datei`), externe Bilder und fehlende Alt-Texte brechen den Build ab.
- Externe Links bekommen `rel="noopener noreferrer"`.
- Dateinamen der Downloads werden geprüft, Symlinks abgelehnt, maximal 50 MB je Datei.

## Lieferkette

- Actions per Commit-SHA, Basis-Images per Digest, Lockfile eingecheckt, Dependabot wöchentlich.
- Kein `pull_request_target`, überall `permissions: contents: read`, Schreibrechte nur im Release-Job.
- `persist-credentials: false` bei jedem Checkout.
- Security-Workflow: CodeQL, gitleaks (Image per Digest, ohne Netzwerk), `npm audit`, Dependency Review.
- Images mit SBOM und Provenance.
- Mehrstufige Dockerfiles: Build, Tests und `npm ci` laufen in eigenen Stufen. Das Website-Image enthält nur den
  statischen Export, Chat-Proxy und Theme-Service nur Node, den Quellcode und Produktionspakete, ohne npm/npx (CI prüft das).
- Keine Secrets als `ARG`/`ENV` im Dockerfile (`FORM_GATEWAY_TOKEN`, `BASIC_AUTH_*` nur zur Laufzeit;
  leerer Standard über `docker/04-secret-defaults.envsh`).

## Datenschutz

Auf den öffentlichen Seiten keine Cookies. Im `localStorage` steht nur die Auswahl aus dem Cookie-Hinweis
(`h2-consent-v1`). Im geschützten Bereich setzt oauth2-proxy nach der Anmeldung das technisch notwendige
Sitzungscookie `_h2_protect` (HttpOnly, Secure, SameSite=Lax, 8 Stunden) und kurzzeitig ein CSRF-Cookie für den
Anmeldeablauf.
Der KI-Assistent sendet erst nach Zustimmung Daten an den Chat-Proxy.
