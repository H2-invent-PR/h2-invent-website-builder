# Formulare

Formulare werden im **Content-Repo** definiert (`forms/<id>.yaml`) und per ` ```form ` in beliebige
Content-Seiten eingebunden. Wie man Formulare schreibt und einbindet, steht im Content-Repo in `FORMULARE.md`.
Diese Seite beschreibt den Betrieb: Build, Formular-Dienst, Zustellung per E-Mail und Webhook.

````
Content-Repo: forms/<id>.yaml + Seite mit ```form
        │ Build (prepare-content): Definition prüfen, Fehler brechen den Build ab
        ▼
Website: Seite mit Formular, /forms/<id>.json (öffentlich, nur Felder und Schlüssel)
        │ Browser: /api/form/<id>/session, /api/form/<id>/submit
        ▼
nginx ──auth_request──► oauth2-proxy ──► Keycloak
  │  X-Auth-Request-Email (bestätigt) + X-Form-Gateway
  ▼
form-service ── liest /forms/<id>.json von der Website und prüft erneut
  ├──► SMTP: Mail an FORM_MAIL_<SCHLÜSSEL> (optional mit ZIP), Bestätigung an die Person
  ├──► Webhook: POST an FORM_WEBHOOK_<SCHLÜSSEL>_URL, signiert
  └──► Forgejo (nur lesen, nur module: meetling-theme): zugriff.json
````

Voraussetzung: oauth2-proxy und Keycloak wie in [oauth2-proxy.md](oauth2-proxy.md) eingerichtet.

## Grundsätze

| Regel                            | Umsetzung                                                                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content ist fremde Eingabe       | Die Definition nennt nur **Schlüssel** für Empfänger und Webhooks. Adressen, URLs und Secrets stehen nur in der Umgebung des Dienstes. Unbekannte Eigenschaften werden ignoriert.     |
| Feste Bausteine                  | Nur die Feldtypen aus `form-service/src/definition.mjs`, feste Grenzen (Felder, Längen, Dateigrößen), Dateien nur PNG, JPEG, PDF (Typ aus den ersten Bytes).                          |
| Doppelte Prüfung                 | Beim Build (`scripts/prepare-content.mjs`) und im Dienst zur Laufzeit mit demselben Code. Die Prüfung im Browser ist nur eine Hilfe.                                                  |
| E-Mail-Adresse ist echt          | Senden nur nach Anmeldung über oauth2-proxy. nginx übernimmt `X-Auth-Request-Email` und überschreibt einen mitgeschickten Header. Formulare ohne Anmeldung sind (noch) nicht möglich. |
| Nur nginx darf den Dienst fragen | Jede Anfrage braucht `X-Form-Gateway` mit `FORM_GATEWAY_TOKEN` (mindestens 32 Zeichen). Zusätzlich NetworkPolicy bzw. eigenes Overlay-Netz.                                           |
| Nichts geht still verloren       | Scheitert eine Zustellung (Mail oder Webhook), bekommt die Person einen Fehler und keine Bestätigung. Das Log nennt, was schon zugestellt war.                                        |
| Missbrauch                       | nginx 30 Anfragen/Minute je IP; Dienst je E-Mail und Formular `SUBMIT_PER_DAY` (Standard 10); gleiche Anfrage innerhalb von 10 Minuten nur einmal.                                    |

## Konfiguration `form-service`

| Variable                                                              | Wert                                                                                                  |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `FORM_GATEWAY_TOKEN`                                                  | Secret, ≥ 32 Zeichen, gleicher Wert im Website-Container                                              |
| `FORM_DEFINITIONS_URL`                                                | Adresse der Website von innen, z. B. `http://website:8080/forms/` (Zwischenspeicher 60 s)             |
| `SITE_URL`                                                            | Standard `https://h2-invent.com` (erlaubte Herkunft)                                                  |
| `FORM_MAIL_<SCHLÜSSEL>`                                               | Empfänger für `delivery.mail: <schlüssel>`, mehrere mit Komma. Schlüssel in Großbuchstaben, `-` → `_` |
| `FORM_WEBHOOK_<SCHLÜSSEL>_URL`                                        | Ziel für `delivery.webhook: <schlüssel>`, nur `https`                                                 |
| `FORM_WEBHOOK_<SCHLÜSSEL>_SECRET`                                     | Secret für die Signatur, ≥ 32 Zeichen                                                                 |
| `FORM_WEBHOOK_<SCHLÜSSEL>_TIMEOUT_MS`                                 | Standard 10000                                                                                        |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Mailserver; ohne `SMTP_SECURE=true` wird STARTTLS verlangt                                            |
| `MAIL_FROM`, `MAIL_REPLY_TO`                                          | Absender; Antwortadresse der Bestätigungen (optional)                                                 |
| `FORGEJO_URL`, `FORGEJO_REPO`, `FORGEJO_TOKEN`                        | Nur für `module: meetling-theme`: Repo mit `zugriff.json`, Token nur `read:repository`                |
| `THEME_ACCESS_FILE`, `THEME_ACCESS_TTL_MS`                            | Standard `zugriff.json`, 60000                                                                        |
| `SUBMIT_PER_DAY`                                                      | Standard 10 je E-Mail und Formular                                                                    |

Fehlt der Schlüssel einer Definition in der Umgebung, antwortet das Formular mit „gerade nicht verfügbar“ und das
Log nennt die fehlende Variable. Secrets können auch als Datei kommen (`<NAME>_FILE`).

Im **Website-Container**: `FORM_SERVICE_UPSTREAM` (z. B. `form-service:8082`) und `FORM_GATEWAY_TOKEN`. nginx löst
den Namen beim Start auf; wird der Dienst neu angelegt, die Website neu starten.

## Zustellung per E-Mail

- Mail an `FORM_MAIL_<SCHLÜSSEL>`, Antwortadresse ist die angemeldete Person, Betreff `<Titel> <Referenz>: <erstes Pflicht-Textfeld>`.
- Mit `attachment: zip` (Standard, wenn das Formular Dateien hat) liegt ein ZIP bei:
  - `<id>-<referenz>/data.json` (alle Angaben, siehe Webhook ohne Dateiinhalte) und die Dateien als `<key>.<endung>`;
  - bei `module: meetling-theme` heißt der Ordner wie das Theme-Kürzel und enthält zusätzlich `theme.json`.
- Bestätigung an die Person (`confirmation: true`, Standard): Titel, Referenz, ihre eigenen Angaben, kein Anhang.

## Zustellung per Webhook

`POST` an `FORM_WEBHOOK_<SCHLÜSSEL>_URL` mit JSON:

```json
{
  "form": "anfrage",
  "title": "Workshop-Anfrage",
  "reference": "F-0CBE3549",
  "submittedAt": "2026-12-25T17:09:49.631Z",
  "submittedBy": "kontakt@beispiel.example",
  "values": { "firma": "Beispiel AG", "thema": "admin", "teilnehmende": 12 },
  "consents": { "privacy": true },
  "uploads": [
    { "key": "agenda", "filename": "agenda.pdf", "contentType": "application/pdf", "size": 14, "data": "<Base64>" }
  ]
}
```

Bei `module: meetling-theme` zusätzlich `theme` (Kürzel) und `themeJson`.

Header: `X-Form-Id`, `X-Form-Reference` (eindeutig, zum Erkennen von Wiederholungen), `X-Form-Timestamp`
(Unix-Sekunden), `X-Form-Signature: sha256=<hex>` mit `HMAC-SHA256(secret, "<timestamp>.<body>")`.
Antwort 2xx = zugestellt. Bei 5xx oder Netzwerkfehler versucht der Dienst es einmal erneut, bei 4xx nicht.

Signatur prüfen (Node.js):

```js
import crypto from "node:crypto";
const expected = "sha256=" + crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
const ok =
  expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
// zusätzlich: |jetzt - timestamp| < 300 Sekunden
```

## Modul `meetling-theme`

Für das Theme-Formular: Freischaltung über `zugriff.json` im Theme-Repo auf Forgejo (nur lesen), Vorschau im Formular,
`theme.json` aus den Feldern mit `target`.

```json
{
  "themes": {
    "musterstadt": { "emails": ["it@musterstadt.de"], "domains": [] },
    "beispiel-gmbh": { "emails": [], "domains": ["beispiel.de"] }
  }
}
```

Domains gelten genau, ohne Subdomains. Darf eine Adresse mehrere Themes pflegen, zeigt das Formular ein Feld für das
Kürzel; der Dienst prüft es, ohne die erlaubten Kürzel zu nennen. Forgejo: Bot-Benutzer mit Lesezugriff, Token nur für
dieses Repo mit `read:repository`.

## Lokal testen

```bash
npm run build && (cd form-service && npm ci)
C="docker compose -f deploy/dev/docker-compose.yml -f deploy/dev/forms/docker-compose.yml"
$C up -d keycloak oauth2-proxy forgejo mailpit webhook-mock
sh deploy/dev/forms/setup.sh
$C up -d form-service website
```

Beispiele aus `content-sample/forms/`: `http://localhost:8080/tools/konfigurator/` (Theme, E-Mail mit ZIP in Mailpit
auf Port 8025) und `http://localhost:8080/workshop-anfrage/` (Webhook an `webhook-mock`, prüft die Signatur, Log in
`deploy/dev/forms/logs/webhooks.jsonl`). `partner-test` ist für das Theme freigeschaltet, `kunde-test` nicht.

## Datenschutz

Verarbeitet werden die E-Mail-Adresse aus der Anmeldung und die Angaben im Formular. Empfänger sind die konfigurierten
Postfächer bzw. Webhook-Ziele. Die Datenschutzerklärung (Content-Repo) muss die Formulare, Zweck, Empfänger und
Speicherdauer nennen.
