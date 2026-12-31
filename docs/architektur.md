# Architektur

## Build-Ablauf

1. `scripts/prepare-content.mjs` wählt die Quelle (`CONTENT_DIR`, sonst `./content`, sonst `./content-sample`),
   kopiert die Markdown-Dateien nach `.content/`, rechnet Bilder in WebP um (480, 960, max. 1600 px)
   und kopiert PDFs aus `blog/`, `tutorials/` und `temp/` nach `public/media/`. Bestehende PDFs in
   `public/media/` werden vor dem Kopieren entfernt. Downloads aus `protect/<gruppe>/files/` bleiben geschützt.
   Symlinks und unzulässige Dateinamen werden abgelehnt.
2. `scripts/optimize-images.mjs` erzeugt WebP-Varianten (480 bis 1920 px) der Fotos und Logos aus `assets/`.
3. `next build` mit `output: "export"`. `src/lib/content.ts` prüft jedes Frontmatter mit zod und sammelt
   alle Fehler mit Datei und Feld, bevor der Build abbricht.
4. `scripts/postbuild.mjs` setzt pro HTML-Seite eine CSP als `<meta>` mit SHA-256-Hashes der Inline-Skripte,
   legt die Markdown-Fassungen (`…/index.md`) für LLMs ab und bricht ab, wenn eine Seite externe
   Skripte, Styles, Schriften oder Bilder lädt.
5. Im Dockerfile werden Textdateien zusätzlich mit gzip -9 vorkomprimiert (`gzip_static`).

## Routen

| Pfad                                                   | Quelle                                                                 |
| ------------------------------------------------------ | ---------------------------------------------------------------------- |
| `/`                                                    | `src/app/page.tsx`, News aus den neuesten Blog- und Tutorial-Einträgen |
| `/loesungen/meetling/`                                 | Code (Produktseite mit FAQ und JSON-LD)                                |
| `/blog/`, `/blog/<slug>/`                              | Content-Repo `blog/`                                                   |
| `/tutorials/`, `/tutorials/<slug>/`                    | Content-Repo `tutorials/`                                              |
| frei wählbar über `url`                                | Content-Repo `temp/` (Impressum, Datenschutz, Aktionen)                |
| `/protect/<gruppe>/…`                                  | Content-Repo `protect/`, nur über oauth2-proxy                         |
| `/suche/`                                              | clientseitige Suche über `/search.json` (ohne /protect)                |
| `/sitemap.xml`, `/robots.txt`, `/rss.xml`, `/llms.txt` | erzeugt beim Build                                                     |

## Geschwindigkeit

- Kein Request an fremde Server. Schriften (variable woff2, nur latin) werden vorgeladen, Fallback-Metriken verhindern Layout-Sprünge.
- CSS wird inline in die Seite geschrieben (`experimental.inlineCss`), kein blockierendes Stylesheet.
- Bilder als WebP mit `srcset`, `width`/`height` und `loading="lazy"`; nur das Hero-Bild mit `fetchpriority="high"`.
- `/_next/static` ein Jahr `immutable`, Bilder 30 Tage, HTML 5 Minuten.

Messung am Container (2026-12-13, Startseite): Desktop LCP 0,18 s; Handy mit langsamem 4G und
vierfach gedrosselter CPU LCP 0,8 s; CLS 0; 0 externe Anfragen; HTML gzip 38 KB.

## Suchmaschinen und Sprachmodelle

| Datei                                   | Inhalt                                                                                                                                                      | Quelle                                               |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `/robots.txt`                           | Regeln für alle Crawler, getrennt nach Suche/KI-Antworten und KI-Training, Verweis auf Sitemap und llms.txt                                                 | `src/lib/robots.ts`                                  |
| `/sitemap.xml`                          | alle öffentlichen Seiten mit Änderungsdatum und Vorschaubild                                                                                                | `src/app/sitemap.ts`                                 |
| `/llms.txt`                             | Überblick nach llmstxt.org mit Links auf die Markdown-Fassungen                                                                                             | `src/lib/llms.ts`                                    |
| `/llms-full.txt`                        | Volltext aller öffentlichen Seiten (ohne Rechtstexte)                                                                                                       | `scripts/llm-export.mjs`                             |
| `<pfad>/index.md`                       | Markdown-Fassung jeder öffentlichen Seite, verlinkt per `<link rel="alternate" type="text/markdown">`, nginx setzt `Link: rel=canonical` auf die HTML-Seite | `scripts/llm-export.mjs`                             |
| `/manifest.webmanifest`, `/img/icons/*` | App-Manifest und Icons                                                                                                                                      | `src/app/manifest.ts`, `scripts/optimize-images.mjs` |

**Prüfungen auf jeder Seite:** `npm run test:export` läuft nach dem Build in der CI und im Docker-Build (also auch
mit dem echten Content) und prüft jede öffentliche Seite in `out/` (`tests/export/seo-geo.test.ts`):

| Regel                                                 | Grenze                                                                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Titel / Beschreibung                                  | 10–90 / 110–160 Zeichen                                                                                                        |
| Überschriften                                         | genau eine H1, keine Sprünge (h2 → h4), keine leeren                                                                           |
| Titelwörter                                           | mindestens die Hälfte steht im sichtbaren Text                                                                                 |
| Canonical, `og:url`, hreflang `de-DE` und `x-default` | absolut, eigene Adresse auf `SITE_URL`                                                                                         |
| Open Graph / Twitter                                  | `og:title`, `og:description`, `og:type`, `og:locale`, absolutes `og:image`, `twitter:card`                                     |
| Bilder                                                | Alt-Text, außer für Screenreader ausgeblendet                                                                                  |
| Links                                                 | sichtbarer Text oder Bild mit Alt-Text, nicht nur `aria-label`; `target=_blank` mit `noopener`                                 |
| JSON-LD                                               | WebPage mit eigener Adresse, Organization, kein `@text`; SoftwareApplication vollständig; jede FAQ-Frage sichtbar, mit Antwort |
| Sitemap                                               | jede Seite enthalten                                                                                                           |
| Sprachmodelle                                         | `index.md` vorhanden, Seite in `llms.txt` oder `llms-full.txt`, Hintergrund unsichtbar und in `index.md`                       |
| `llms.txt`                                            | beginnt mit Kurzfakten, verlinkt Seiten nur als Markdown                                                                       |

Überschriften aus dem Content-Repo werden beim Umwandeln angepasst (`normalizeHeadings` in `src/lib/markdown.ts`):
die höchste Ebene im Text wird H2, Sprünge werden geschlossen.

**Fragen und Antworten:** Seiten mit `questions` (Lösungsseiten in `src/lib/solutions.ts`, Meetling Suite) zeigen
W-Fragen mit direkten Antworten (`QuestionsAnswers`) und geben sie zusätzlich als `FAQPage`-JSON-LD aus
(`src/lib/questions.ts`). `llms.txt` beginnt mit „Kurzfakten“ zu Meetling, Jitsi Admin, Hardened Kubernetes und
H2 invent.

**Hintergrund nur für Sprachmodelle:** Lösungsseiten aus `src/lib/solutions.ts` können `llmContext` (Absätze) haben.
`SolutionPage` und die Meetling-Seite geben sie über `LlmContext` als `<template data-llm-context>` aus; der Browser zeigt sie nicht an. `scripts/llm-export.mjs`
hängt sie in `index.md` und `llms-full.txt` als Abschnitt „Hintergrund“ an. Beispiel: Jitsi Admin (früher Jitsi Meet,
seit 1.7 nur Livekit).

Metadaten und strukturierte Daten kommen aus `src/lib/seo.ts`: Canonical, hreflang, Open Graph und Twitter mit
1200×630-Vorschaubild (JPEG, beim Build erzeugt), JSON-LD als verknüpfter `@graph` (Organization, WebSite mit
SearchAction, WebPage, BreadcrumbList, BlogPosting/TechArticle, CollectionPage mit ItemList, SoftwareApplication).

Die Organisation steht mit Adresse, E-Mail und Gründungsjahr auf jeder Seite, dazu der Standort als
`ProfessionalService` mit Koordinaten (lokale Suche).

### Branchen und Personen

Branchenseiten unter `/branchen/<slug>/` kommen aus `src/lib/industries.ts`, neue Einträge zusätzlich in `CODE_ROUTES`
(`src/site.config.ts`) aufnehmen. Die Geschäftsführung unter „Über uns“ steht in `src/lib/people.ts`; das Feld
`certifications` erscheint nur, wenn es gefüllt ist.

### Umzug von der bisherigen Website

Adressen der REDAXO-Website leitet `docker/nginx.conf` per 301 direkt auf die passende neue Seite. Seiten ohne
Schrägstrich am Ende und `www.h2-invent.com` leiten auf die eine kanonische Adresse. Die Weiterleitungen mindestens ein
Jahr behalten, besser dauerhaft.

Die ausführlichen Texte der bisherigen Produkt- und Dienstleistungsseiten stehen in `src/lib/solution-texts.ts`
(Abschnitte, Fragen und Antworten, verwandte Seiten). `tests/export/bisherige-website.test.ts` prüft, dass jede
bisherige Adresse ankommt und die Suchbegriffe der alten Seiten sichtbar bleiben.

`scripts/postbuild.mjs` bricht den Build ab, wenn ein interner Link ins Leere zeigt (z. B. nach dem Umbenennen eines Beitrags).
