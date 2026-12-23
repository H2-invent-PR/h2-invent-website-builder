# Theme-Konfigurator

Unter `/tools/konfigurator/` füllen freigeschaltete Kunden ein Formular für ihr Meetling-Theme aus (Angaben, Farben,
Logos, mit Vorschau). Der eigene Container `theme-service` prüft alles, baut ein ZIP mit `theme.json` und den Bildern
und schickt es per E-Mail an H2 invent; die Person erhält eine Bestätigung. Ins Repo wird dabei nichts geschrieben.

```
Browser ──► nginx ──auth_request──► oauth2-proxy ──► Keycloak
              │  X-Auth-Request-Email (bestätigt) + X-Theme-Gateway
              ▼
         theme-service ──► Forgejo: nur lesen von main (zugriff.json, questions.json)
              └──────────► SMTP: ZIP (theme.json + Bilder) an das Team, Bestätigung an die Person
```

Optional (abgeschaltet): Zustellung als Pull Request statt per E-Mail (`THEME_DELIVERY=pr`) und ein Chat mit einem
LibreChat-Agenten (`THEME_CHAT_ENABLED=true`, Abschnitte „LibreChat einrichten“ und „Andere KI-Schnittstelle“).

Voraussetzung: oauth2-proxy und Keycloak wie in [oauth2-proxy.md](oauth2-proxy.md) eingerichtet.

## Grundsätze

| Regel                            | Umsetzung                                                                                                                                                                                                                                                            |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-Mail-Adresse ist echt          | Seite und API nur nach Anmeldung über oauth2-proxy (Keycloak). nginx übernimmt `X-Auth-Request-Email` aus oauth2-proxy und überschreibt einen mitgeschickten Header des Browsers. oauth2-proxy akzeptiert nur bestätigte E-Mail-Adressen.                            |
| Nur nginx darf den Dienst fragen | Jede Anfrage braucht `X-Theme-Gateway` mit `THEME_GATEWAY_TOKEN` (mindestens 32 Zeichen, nur nginx und Dienst kennen es). Zusätzlich NetworkPolicy.                                                                                                                  |
| Berechtigung prüft der Dienst    | `zugriff.json` im Repo ordnet E-Mails oder Domains Themes zu. Der Dienst entscheidet beim Laden und beim Absenden. Browser (und ggf. Agent) erfahren nur „berechtigt“, „Kürzel nötig“ oder „nicht berechtigt“.                                                       |
| Nie Repo-Daten an den Chat       | Zugriffsdatei, vorhandene Themes, Kürzel anderer Kunden und PR-Adressen gehen weder an den Agenten noch an den Browser. Die Mail an die Person enthält nur ihre eigenen Angaben. Tests: `tests/unit/theme-service.test.ts` (Markierung im simulierten Repo).         |
| Ausnahme Fragenkatalog           | `questions.json` enthält nur Feldbeschreibungen, keine Kundendaten. Nach strenger Prüfung gehen Beschriftungen, Fragen und Hinweise an den Agenten; der Browser bekommt nur Schlüssel, Beschriftung und Pflicht, und nur bei berechtigten Konten.                    |
| Zustellung                       | Standard E-Mail: ZIP `theme-<kürzel>-<ref>.zip` mit `<kürzel>/theme.json` und Bildern an `MAIL_TEAM`. Scheitert diese Mail, bekommt die Person einen Fehler statt einer Bestätigung. Mit `THEME_DELIVERY=pr`: neuer Branch und Pull Request (main bleibt geschützt). |
| Absenden nur durch die Person    | „Theme senden“ ist ein Bedienelement. Der Dienst prüft beim Absenden alles erneut (die Prüfung im Browser ist nur eine Hilfe).                                                                                                                                       |
| Strenge Prüfung                  | Farben nur als Hex, Adressen nur `https`, Support-Link `https` oder E-Mail, Textlängen begrenzt, Bilder nur PNG/JPEG ≤ 2 MB mit plausiblen Abmessungen.                                                                                                              |
| Missbrauch                       | nginx 30 Anfragen/Minute je IP; Dienst je E-Mail 15 Chat-Anfragen/Minute, 300/Tag, 5 Absendungen/Tag; gleiche Anfrage innerhalb von 10 Minuten nur einmal.                                                                                                           |

## Konfiguration `theme-service`

| Variable                                                              | Wert                                                                                           |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `THEME_GATEWAY_TOKEN`                                                 | Secret, ≥ 32 Zeichen, gleicher Wert in nginx (Website-Container)                               |
| `THEME_DELIVERY`                                                      | `mail` (Standard, ZIP per E-Mail) oder `pr` (Branch + Pull Request in Forgejo)                 |
| `THEME_CHAT_ENABLED`                                                  | Standard aus; `true` schaltet `/api/theme/chat` ein, dann sind die `LIBRECHAT_*`-Werte Pflicht |
| `LIBRECHAT_URL`                                                       | z. B. `https://chat.h2-invent.intern`                                                          |
| `LIBRECHAT_API_KEY`                                                   | Secret: Agent-API-Schlüssel (siehe unten)                                                      |
| `LIBRECHAT_AGENT_ID`                                                  | ID des Agenten (`agent_…`, im Agent-Builder unter Advanced Settings)                           |
| `LLM_API_PATH`                                                        | leer lassen für LibreChat (Standard `/api/agents/v1/chat/completions`); siehe unten            |
| `LLM_MODEL`                                                           | leer lassen für LibreChat (dann gilt `LIBRECHAT_AGENT_ID`); sonst Modellname                   |
| `FORGEJO_URL`, `FORGEJO_REPO`                                         | z. B. `https://git.h2-invent.intern`, `h2/meetling-themes`                                     |
| `FORGEJO_TOKEN`                                                       | Secret: Token des Bot-Benutzers, nur für dieses Repo; `read:repository` genügt bei `mail`      |
| `FORGEJO_BASE_BRANCH`                                                 | Standard `main`                                                                                |
| `THEME_QUESTIONS_FILE`                                                | Standard `questions.json` (auf `main`); fehlt sie, gilt `questions.default.json` aus dem Image |
| `THEME_ACCESS_FILE`                                                   | Standard `zugriff.json` (auf `main`)                                                           |
| `THEME_DIR`                                                           | Standard `themes/{slug}` (dort `theme.json`, `logo.png`, `favicon.png`, `favoriteLogo.png`)    |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Mailserver; ohne `SMTP_SECURE=true` wird STARTTLS verlangt                                     |
| `MAIL_FROM`, `MAIL_TEAM`                                              | Absender, Empfänger bei H2 invent                                                              |
| `SITE_URL`                                                            | Standard `https://h2-invent.com` (erlaubte Herkunft)                                           |

Secrets gehen auch als Datei: `<NAME>_FILE` (z. B. `FORGEJO_TOKEN_FILE=/run/secrets/forgejo`).

Im Website-Container: `THEME_SERVICE_UPSTREAM` (z. B. `theme-service:8082`) und `THEME_GATEWAY_TOKEN`.

## Forgejo einrichten

1. Bot-Benutzer anlegen, z. B. `theme-bot`. Er ist nur Mitarbeiter mit Schreibrecht im Theme-Repo.
2. Für den Bot ein Token nur für dieses Repo erzeugen (Einstellungen → Anwendungen → „Bestimmte Repositorys“):
   `read:repository` bei Zustellung per E-Mail, `write:repository` nur bei `THEME_DELIVERY=pr`. Jährlich erneuern.
3. Branch-Schutz für `main`: kein direkter Push, Merge nur per Pull Request mit Freigabe.
4. `zugriff.json` auf `main`:

```json
{
  "themes": {
    "musterstadt": { "emails": ["it@musterstadt.de"], "domains": [] },
    "beispiel-gmbh": { "emails": [], "domains": ["beispiel.de"] }
  }
}
```

Domains gelten genau, ohne Subdomains. Darf eine Adresse mehrere Themes pflegen, zeigt das Formular ein Feld für
das Kürzel; der Dienst prüft es, ohne die erlaubten Kürzel zu nennen. Bei `THEME_DELIVERY=pr` wird eine vorhandene
`theme.json` beim Absenden zusammengeführt; bei Zustellung per E-Mail enthält das ZIP nur die neuen Angaben.

5. `questions.json` auf `main` (Fragenkatalog, siehe unten). Vorlage: `theme-service/questions.default.json`.

## Fragenkatalog anpassen (`questions.json`)

Welche Angaben der Assistent erfragt, wie sie geprüft werden und wo sie in der `theme.json` landen, steht in
`questions.json` im Theme-Repo auf `main`. Änderungen laufen wie alles andere per Pull Request. Der Dienst liest
die Datei spätestens nach einer Minute neu (`THEME_ACCESS_TTL_MS`).

```json
{
  "version": 1,
  "notes": ["Frage die Felder in der angegebenen Reihenfolge ab, Pflichtangaben zuerst."],
  "fields": [
    {
      "key": "organisation",
      "label": "Name der Organisation",
      "type": "text",
      "required": true,
      "max": 100,
      "target": "organisation",
      "question": "Wie heißt Ihre Organisation?"
    },
    {
      "key": "footerLink.text",
      "label": "Footer-Link: Text",
      "type": "text",
      "target": "footer.link.text",
      "group": "footerLink"
    },
    {
      "key": "footerLink.url",
      "label": "Footer-Link: URL",
      "type": "url",
      "target": "footer.link.url",
      "group": "footerLink"
    },
    { "key": "firewallConfigured", "label": "Firewall eingerichtet", "type": "bool", "required": true }
  ]
}
```

| Eigenschaft        | Bedeutung                                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `key`              | Schlüssel im Entwurf, z. B. `header.color` (Buchstaben/Ziffern, bis 4 Ebenen)                                                      |
| `label`            | Beschriftung in der Oberfläche, in Mails und im PR (bis 120 Zeichen)                                                               |
| `type`             | `text`, `url` (nur https), `href` (https oder E-Mail), `color` (Hex), `bool`, `serverId`, `phone`, `slug`                          |
| `required`         | Pflichtangabe                                                                                                                      |
| `max`              | nur bei `text`: Höchstlänge (Standard 100, höchstens 500)                                                                          |
| `question`, `help` | Formulierung bzw. Hinweis für den Assistenten (je bis 300 Zeichen)                                                                 |
| `target`           | Pfad in der `theme.json`, z. B. `colors.badges.internal`. Ohne `target` landet die Angabe nur in PR und Mails (z. B. Kontaktdaten) |
| `group`            | Felder mit gleicher Gruppe nur gemeinsam (ist eins gesetzt, werden alle verlangt)                                                  |
| `section`          | Abschnitt im Formular, z. B. `Farben` (Reihenfolge wie in der Datei; ohne Angabe „Weitere Angaben“)                                |
| `notes`            | bis 10 allgemeine Hinweise für den Assistenten                                                                                     |

Regeln, die der Dienst erzwingt:

- Nur die Typen oben; Prüfregeln sind fest im Code. Neue Felder sind möglich, neue Prüfarten nicht.
- `themeKey` (Kürzel) und `screenshotConsent` (Einwilligung) sind fest eingebaut und dürfen nicht vorkommen.
- `target` darf nicht `schemaVersion`, `assets` oder `updatedAt` sein, und Ziele dürfen sich nicht überschneiden.
- Höchstens 60 Felder, Datei höchstens 64 KB; unbekannte Eigenschaften werden ignoriert.
- Ist die Datei ungültig oder Forgejo nicht erreichbar, bleibt der zuletzt gültige Katalog aktiv (sonst der
  Standard). Das Log nennt nur den Fehler, nie den Inhalt.
- Keine internen Notizen oder Kundendaten in `questions.json` schreiben: Beschriftungen, Fragen und Hinweise gehen
  an den Assistenten.

## LibreChat einrichten

1. Remote Agents für die Rolle des Dienst-Benutzers freigeben (`interface.remoteAgents` bzw. Admin Panel).
2. Eigenen Benutzer für den Dienst verwenden. Ein API-Schlüssel handelt als dieser Benutzer.
3. Beim Agenten „Remote Access“ für diesen Benutzer aktivieren. Freigabe im Chat oder öffentliches Teilen reicht
   für die API nicht.
4. Schlüssel anlegen (Einstellungen → Data & Privacy → Agent API Keys) mit Ablaufdatum, als `LIBRECHAT_API_KEY`.
5. Der Agent bekommt keine Werkzeuge mit Zugriff auf Forgejo, Mail oder Dateien.

Der Dienst ruft `POST /api/agents/v1/chat/completions` auf und schickt als erste Nachricht einen Systemkontext
(Felder, bisherige Angaben, fehlende Angaben, Berechtigung). Empfohlene Anweisungen für den Agenten:

> Du hilfst beim Erfassen eines Meetling-Themes. Halte dich an den Systemkontext. Antworte auf Deutsch, kurz, mit
> höchstens zwei Fragen. Erfinde keine Werte. Wenn die Person Angaben macht, hänge am Ende eine Zeile `[[theme]]`
> und darunter ein JSON-Objekt nur mit neuen oder geänderten Feldern an (Schlüssel wie im Systemkontext). Frage nie
> nach der E-Mail-Adresse und behaupte nie, etwas sei abgesendet.

Die Agents API ist laut LibreChat noch Beta; Formate können sich ändern. Die Antwort wird nur als Text plus
`[[theme]]`-Block ausgewertet, ohne LibreChat-spezifische Felder.

## Andere KI-Schnittstelle (Tests)

Der Dienst spricht das OpenAI-Chat-Format (`messages` mit System-Rolle, Antwort in `choices[0].message.content`).
Ohne Codeänderung lässt sich deshalb statt LibreChat auch ein anderer Anbieter nutzen:

| Ziel                      | `LIBRECHAT_URL`          | `LLM_API_PATH`         | `LLM_MODEL`                  |
| ------------------------- | ------------------------ | ---------------------- | ---------------------------- |
| LibreChat-Agent (Betrieb) | `https://<librechat>`    | leer                   | leer (`LIBRECHAT_AGENT_ID`)  |
| Mistral (nur Tests)       | `https://api.mistral.ai` | `/v1/chat/completions` | z. B. `mistral-small-latest` |
| vLLM / Ollama (lokal)     | `http://<host>:<port>`   | `/v1/chat/completions` | Modellname des Servers       |

`LIBRECHAT_API_KEY` enthält dann den Schlüssel des jeweiligen Anbieters. Mistral ist ein externer Dienst: Dorthin
gehen Gesprächsinhalt und Steuerkontext (mit E-Mail-Adresse), aber nie Repo-Daten. Nur mit Testkonten und einem
eigenen Schlüssel mit Ausgabenlimit testen.

## Lokal testen

```bash
npm run build && (cd theme-service && npm ci)
C="docker compose -f deploy/dev/docker-compose.yml -f deploy/dev/theme/docker-compose.yml"
$C up -d keycloak oauth2-proxy forgejo mailpit
sh deploy/dev/theme/setup.sh
$C up -d theme-service website
```

`http://localhost:8080/tools/konfigurator/`: `partner-test` ist für das Theme `musterstadt` freigeschaltet,
`kunde-test` nicht. Forgejo auf Port 3000, Mails mit ZIP-Anhang in Mailpit auf Port 8025. Für den optionalen Chat
`THEME_CHAT_ENABLED=true` setzen und `librechat-mock` starten (`deploy/dev/theme/mock-librechat.mjs`, übernimmt Zeilen
`feld: wert`, protokolliert jede Anfrage in `deploy/dev/theme/logs/requests.jsonl`).

## Datenschutz

Verarbeitet werden E-Mail-Adresse (aus Keycloak), optional Name und Telefonnummer sowie die Theme-Angaben.
Die Angaben gehen per E-Mail an H2 invent; ein KI-Dienst ist im Standard nicht beteiligt. Die Datenschutzerklärung (Content-Repo) muss den Konfigurator, Zweck, Empfänger
(H2 invent) und Speicherdauer nennen.
