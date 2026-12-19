# h2-invent.com – Website-Builder

Next.js (App Router) mit statischem Export, ausgeliefert von nginx im Container.
Die Inhalte (Markdown) kommen aus dem Content-Repo, Gestaltung und Code liegen hier.

**Grundsätze:** keine externen Ressourcen (Skripte, Styles, Schriften, Bilder liegen alle im Image),
keine Cookies, kein Tracking, strenge Content-Security-Policy ohne `unsafe-inline` für Skripte.

## Schnellstart

```bash
npm ci
npm run dev                 # http://localhost:3000, nutzt content-sample/
CONTENT_DIR=../h2-invent-website-content npm run dev   # mit echten Inhalten
```

| Befehl                                                  | Zweck                                                                                      |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run build`                                         | Inhalte vorbereiten, Bilder optimieren, statischer Export nach `out/`, CSP je Seite setzen |
| `npm test`                                              | Unit-Tests mit Coverage (mindestens 80 %)                                                  |
| `npm run test:export`                                   | Prüfungen auf dem fertigen Export                                                          |
| `npm run lint` / `npm run typecheck` / `npm run format` | Codequalität                                                                               |
| `npm run serve`                                         | `out/` lokal ausliefern (nur zum Testen)                                                   |

Container lokal:

```bash
docker build -t h2-website .
docker run --rm -p 8080:8080 --read-only --tmpfs /tmp --tmpfs /etc/nginx/conf.d:uid=101 h2-website
```

## Aufbau

```
src/app/            Seiten (Startseite, /loesungen/meetling, /blog, /tutorials, /suche, temp-Seiten, /protect)
src/components/     Header, Footer, Karten, Cookie-Hinweis, Chat
src/lib/            Content-Loader, zod-Schema, Markdown-Pipeline
src/design/         Design-Tokens (einzige Stelle für Farbwerte)
src/fonts/          Montserrat und Roboto als woff2 (selbst gehostet)
assets/             Fotos und Logos (werden beim Build in WebP-Größen umgerechnet)
scripts/            prepare-content, optimize-images, postbuild (CSP, Prüfung auf externe Ressourcen)
content-sample/     Beispielinhalte für Entwicklung und Tests
docker/             nginx-Konfiguration und Sicherheits-Header
docs/               Architektur, Betrieb, Sicherheit, Inhalte
```

Weitere Details: [docs/architektur.md](docs/architektur.md), [docs/betrieb.md](docs/betrieb.md),
[docs/sicherheit.md](docs/sicherheit.md), [docs/inhalte.md](docs/inhalte.md),
[docs/oauth2-proxy.md](docs/oauth2-proxy.md), [docs/theme-konfigurator.md](docs/theme-konfigurator.md).

## Mitarbeiten

Änderungen nur per Branch und Pull Request. CI (Lint, Typen, Tests, Build, Container-Test) muss grün sein,
Review laut `.github/CODEOWNERS`. Hinweise für KI-Agenten stehen in [AGENTS.md](AGENTS.md).
