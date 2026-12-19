# Betrieb

## Image

`reg.h2-invent.com/h2-invent-website/nextjs:<version>`. nginx läuft als Benutzer 101 auf Port 8080.
Healthcheck: `GET /healthz`. Das Dateisystem kann schreibgeschützt sein, dann brauchen
`/tmp` und `/etc/nginx/conf.d` ein beschreibbares Volume (emptyDir), weil die Konfiguration beim Start aus
dem Template erzeugt wird.

| Env-Variable            | Standard         | Zweck                                                   |
| ----------------------- | ---------------- | ------------------------------------------------------- |
| `OAUTH2_PROXY_UPSTREAM` | `127.0.0.1:4180` | oauth2-proxy (Sidecar oder Service), nur für `/protect` |

## Geschützter Bereich mit Keycloak

Inhalte aus `protect/<gruppe>/` im Content-Repo liegen unter `/protect/<gruppe>/`. nginx fragt für jede Anfrage per
`auth_request` beim oauth2-proxy `/oauth2/auth?allowed_groups=<gruppe>` an:

| Antwort oauth2-proxy   | nginx                                                                |
| ---------------------- | -------------------------------------------------------------------- |
| 202 (Gruppe passt)     | liefert die Seite bzw. Datei aus                                     |
| 401 (nicht angemeldet) | 302 auf `/oauth2/start?rd=<Pfad>`, weiter zur Anmeldung bei Keycloak |
| 403 (andere Gruppe)    | Seite `/zugriff-verweigert/` mit Status 403                          |
| nicht erreichbar       | 500, der Bereich bleibt gesperrt                                     |

Die Gruppe liest nginx aus `$request_uri`. Passt sie nicht zur Gruppe im normalisierten Pfad (z. B.
`/protect/a/../b/`), antwortet nginx mit 404, bevor oauth2-proxy gefragt wird. Regressionstests:
`tests/unit/nginx-protect.test.ts`.

Die Leiste oben im Bereich zeigt den angemeldeten Namen (`/oauth2/userinfo`) und „Abmelden“
(`/oauth2/sign_out?rd=/`). Mit `OAUTH2_PROXY_BACKEND_LOGOUT_URL` beendet oauth2-proxy dabei auch die Sitzung in
Keycloak.

### oauth2-proxy

Konfiguration: `deploy/oauth2-proxy/oauth2-proxy.cfg` (keycloak-oidc, PKCE, nur Auth-Antworten über
`static://202`, Cookie `_h2_protect`, 8 Stunden, HttpOnly, SameSite=Lax). Umgebungsabhängige Werte als Env:

| Env-Variable                      | Wert                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------- |
| `OAUTH2_PROXY_OIDC_ISSUER_URL`    | `https://<keycloak>/realms/<realm>`                                                         |
| `OAUTH2_PROXY_CLIENT_ID`          | `h2-invent-website`                                                                         |
| `OAUTH2_PROXY_REDIRECT_URL`       | `https://h2-invent.com/oauth2/callback`                                                     |
| `OAUTH2_PROXY_BACKEND_LOGOUT_URL` | `https://<keycloak>/realms/<realm>/protocol/openid-connect/logout?id_token_hint={id_token}` |
| `OAUTH2_PROXY_TRUSTED_PROXY_IPS`  | Sidecar: `127.0.0.1/32`                                                                     |
| `OAUTH2_PROXY_CLIENT_SECRET`      | nur als Secret                                                                              |
| `OAUTH2_PROXY_COOKIE_SECRET`      | nur als Secret, 32 Byte: `openssl rand -base64 32 \| tr -- '+/' '-_'`                       |

Beispiele: `deploy/compose/docker-compose.yml` (eigener Dienst, `OAUTH2_PROXY_UPSTREAM=oauth2-proxy:4180`) und
`deploy/kubernetes/website-mit-oauth2-proxy.yaml` (Sidecar, Standard `127.0.0.1:4180`). Image per Digest gepinnt
(v7.15.6).

### Keycloak-Client einrichten

1. Client `h2-invent-website` anlegen: OpenID Connect, „Client authentication“ an (vertraulich), nur „Standard flow“.
2. Valid redirect URIs: `https://h2-invent.com/oauth2/callback`; Valid post logout redirect URIs: `https://h2-invent.com/*`.
3. Advanced → „Proof Key for Code Exchange Code Challenge Method“: `S256`.
4. Client scopes → `h2-invent-website-dedicated` → Mapper „Group Membership“: Token Claim Name `groups`,
   „Full group path“ aus, in ID-Token, Access-Token und Userinfo.
5. Gruppen anlegen, die genau wie die Ordner im Content-Repo heißen (`protect/partner/` → Gruppe `partner`), und
   Benutzer zuordnen. Benutzer brauchen eine bestätigte E-Mail-Adresse.
6. Client-Secret (Tab „Credentials“) als `OAUTH2_PROXY_CLIENT_SECRET` hinterlegen.

### Lokal entwickeln

`deploy/dev/docker-compose.yml` startet Keycloak mit dem Test-Realm `h2-dev` (`deploy/dev/realm-h2-dev.json`),
oauth2-proxy und nginx mit dem lokalen Export:

```bash
npm run build
docker compose -f deploy/dev/docker-compose.yml up -d
# nach jedem weiteren npm run build: docker compose -f deploy/dev/docker-compose.yml restart website
sh deploy/dev/smoke-test.sh
```

| Benutzer (Passwort = Name) | Gruppe    | Ergebnis auf `/protect/partner/` |
| -------------------------- | --------- | -------------------------------- |
| `partner-test`             | `partner` | Seite wird angezeigt             |
| `kunde-test`               | `kunden`  | „Kein Zugriff“ (403)             |
| `ohne-gruppe`              | –         | „Kein Zugriff“ (403)             |

Keycloak-Admin: <http://localhost:8180/admin> (`admin` / `admin`). `npm run build` legt `out/` neu an; danach und nach
Änderungen an `docker/nginx.conf` den Website-Container neu starten:
`docker compose -f deploy/dev/docker-compose.yml restart website`. Alle Zugangsdaten dort sind Testwerte nur für die
lokale Umgebung.

## Theme-Konfigurator

Eigener Container `theme-service` hinter nginx und oauth2-proxy, Seite `/tools/konfigurator/`. Einrichtung von
Forgejo, LibreChat, SMTP und Kubernetes: [theme-konfigurator.md](theme-konfigurator.md).

## Releases

- `release.yml` berechnet den Tag mit `H2-invent/action-compute-tag` (Preview bei offenem PR, final nach Merge).
- Nach einem Merge nach `main` gibt es zusätzlich `latest` und einen Git-Tag.
- Ein Merge im Content-Repo löst `repository_dispatch` (`content-updated`) aus; das Image wird mit neuem Inhalt
  als `<letzte Version>-content.<run_id>` und `latest` gebaut.

## Einrichtung im Builder-Repo

| Typ      | Name                 | Wert                                                                       |
| -------- | -------------------- | -------------------------------------------------------------------------- |
| Variable | `CONTENT_REPO`       | `H2-invent-PR/h2-invent-website-content`                                   |
| Variable | `SITE_URL`           | `https://h2-invent.com`                                                    |
| Secret   | `CONTENT_REPO_TOKEN` | Fine-grained Token, nur Content-Repo, „Contents: read“                     |
| Secret   | `REGISTRY_USERNAME`  | Benutzer für `reg.h2-invent.com` (nur Push auf `h2-invent-website/nextjs`) |
| Secret   | `REGISTRY_PASSWORD`  | Passwort bzw. Token dazu                                                   |

Ohne `CONTENT_REPO_TOKEN` baut CI mit `content-sample/`.

Die Repos liegen seit 2026-12-14 in der Organisation `H2-invent-PR`. Fine-grained Tokens gelten nur für den
„Resource owner“, für den sie erstellt wurden. Tokens von vor dem Umzug (Owner `holzi1005`) müssen neu erstellt werden,
mit Owner `H2-invent-PR`. Das betrifft `CONTENT_REPO_TOKEN` hier sowie `BUILDER_REPO_TOKEN` und `BUILDER_DISPATCH_TOKEN`
im Content-Repo. Die Organisation muss Fine-grained Tokens erlauben (Settings → Personal access tokens) und unter
Settings → Actions → General die Actions `docker/*`, `github/codeql-action/*` und `H2-invent/action-compute-tag`
zulassen.

## KI-Assistent

Die Website ruft `/api/chat` erst nach Zustimmung im Cookie-Hinweis auf. nginx leitet die Anfrage an den
Chat-Proxy weiter (`chat-proxy/`, Image `reg.h2-invent.com/h2-invent-website/chat-proxy:<version>`). Der Proxy
fragt Mistral AI über die Conversations-API (`POST /v1/conversations`, immer mit `store: false`). Zwei Betriebsarten:

- **Ohne Agent (empfohlen):** `MISTRAL_LIBRARY_IDS` setzen. Der Proxy schickt Modell, Anweisungen und das Werkzeug
  `document_library` mit den Library-IDs bei jeder Frage mit. Nötig, weil Mistral für neue Organisationen keine Agenten
  der Agents-API v1 mehr anlegt („Creating agents is not available for this organization“).
- **Mit Agent:** `MISTRAL_AGENT_ID` setzen (bestehender Agent, `ag_…`). Dann gelten Modell und Anweisungen des Agenten.

**Folgefragen:** Ohne Agent hängt der Proxy an die Anweisungen immer die Regel `FOLLOW_UP_RULE` aus
`chat-proxy/src/handler.mjs` an. Das Modell schließt jede Antwort mit einer Zeile `[[folgefragen]]` und zwei bis drei
Fragen ab. Der Proxy trennt sie ab (`splitFollowUps`) und liefert sie als `followUps` (höchstens drei, reiner Text). Der
Chat zeigt sie als Buttons wie die Startvorschläge. Mit Agent muss diese Regel in den Anweisungen des Agenten stehen,
sonst erscheinen keine Folgefragen.

```
Browser ──POST /api/chat──▶ nginx (Port 8080) ──▶ chat-proxy (Port 8081) ──▶ api.mistral.ai
```

Der Proxy läuft als Benutzer 1000 ohne Abhängigkeiten und darf ein schreibgeschütztes Dateisystem haben.

| Env-Variable (Chat-Proxy) | Standard                    | Zweck                                                                         |
| ------------------------- | --------------------------- | ----------------------------------------------------------------------------- |
| `MISTRAL_API_KEY`         | –                           | Pflicht, nur als Secret                                                       |
| `MISTRAL_API_KEY_FILE`    | –                           | stattdessen: Pfad zu einer Secret-Datei, z. B. `/run/secrets/mistral_api_key` |
| `MISTRAL_LIBRARY_IDS`     | –                           | ID(s) der Library, kommagetrennt (Betrieb ohne Agent)                         |
| `MISTRAL_AGENT_ID`        | –                           | stattdessen: ID eines bestehenden Agenten (`ag_…`)                            |
| `MISTRAL_MODEL`           | `mistral-medium-latest`     | Modell (nur ohne Agent)                                                       |
| `MISTRAL_INSTRUCTIONS`    | deutscher Standardtext      | Anweisungen an das Modell (nur ohne Agent)                                    |
| `MISTRAL_TEMPERATURE`     | `0.3`                       | nur ohne Agent                                                                |
| `SITE_URL`                | `https://h2-invent.com`     | Nur Anfragen mit diesem `Origin` werden beantwortet                           |
| `SITE_INDEX_URL`          | leer                        | z. B. `http://website:8080/search.json`, ordnet Quellen Seiten zu             |
| `RATE_LIMIT_PER_MINUTE`   | `10`                        | Fragen je Client und Minute                                                   |
| `RATE_LIMIT_PER_DAY`      | `100`                       | Fragen je Client und Tag                                                      |
| `MISTRAL_TIMEOUT_MS`      | `30000`                     | Zeitlimit für Mistral                                                         |
| `MISTRAL_API_URL`         | `https://api.mistral.ai/v1` | nur für Tests ändern                                                          |

| Env-Variable (Website) | Standard         | Zweck                                                         |
| ---------------------- | ---------------- | ------------------------------------------------------------- |
| `CHAT_PROXY_UPSTREAM`  | `127.0.0.1:8081` | Adresse des Chat-Proxys (Sidecar oder Service)                |
| `REAL_IP_FROM`         | `127.0.0.1`      | Netz des Ingress; nötig, damit Rate-Limits je Besucher zählen |

Schutz: nur `POST`, nur JSON bis 16 KB, höchstens 8 Nachrichten zu je 1.000 Zeichen, Origin-Prüfung,
Rate-Limit in nginx (20 je Minute und IP) und im Proxy. Fragen werden nicht protokolliert, nur Fehler.
Quellen werden nur ausgegeben, wenn sie auf öffentliche Seiten der Website zeigen (nie `/protect`).
Ist der Proxy nicht erreichbar, antwortet nginx mit 503 und die Website zeigt die Telefonnummer.

Beispiel (Docker Compose):

```yaml
services:
  website:
    image: reg.h2-invent.com/h2-invent-website/nextjs:latest
    environment:
      CHAT_PROXY_UPSTREAM: chat:8081
  chat:
    image: reg.h2-invent.com/h2-invent-website/chat-proxy:latest
    read_only: true
    environment:
      MISTRAL_LIBRARY_IDS: <library_id>
      SITE_INDEX_URL: http://website:8080/search.json
    env_file: chat.env # enthält MISTRAL_API_KEY, nicht ins Repo
```

## Inhalte im Release

Ist die Variable `CONTENT_REPO` gesetzt, laden CI und Release das Content-Repo immer nach `./content`.
`CONTENT_REPO_TOKEN` ist optional: ohne Token liest der Checkout mit `github.token`, das reicht nur für ein
öffentliches Content-Repo. Der Release baut dann mit `REQUIRE_CONTENT=true`, schlägt der Checkout fehl,
bricht der Release ab statt Beispielinhalte auszuliefern. Ohne Variable bauen CI und Release mit
`content-sample/`, der Release meldet das als Warnung.

| Typ                     | Name                 | Wert                                                                                    |
| ----------------------- | -------------------- | --------------------------------------------------------------------------------------- |
| Variable (nicht Secret) | `CONTENT_REPO`       | `H2-invent-PR/h2-invent-website-content`                                                |
| Secret                  | `CONTENT_REPO_TOKEN` | Fine-grained Token, nur Content-Repo, „Contents: read“ (bei öffentlichem Repo optional) |

Bei `repository_dispatch` aus dem Content-Repo wird genau der Commit aus `client_payload.sha` gebaut.
Im Log zeigt der Schritt „Inhalte anzeigen“ Commit und Anzahl der Einträge je Bereich.

## Produktversionen

Beim Build holt `scripts/fetch-versions.mjs` die aktuelle Version von Meetling (`H2-invent/jitsi-admin`) und SKiB
(`H2-invent/skib-unsere-schulkindbetreuung`) aus den GitHub-Releases (ohne Releases: aus den Tags). Gezeigt wird nur
Major.Minor, z. B. „1.5, September 2026“ (Datum des x.y.0-Releases). Vorabversionen und Entwürfe zählen nicht.

- Die Version erscheint auf `/loesungen/meetling/` und `/loesungen/skib/` unter „Aktuelle Version“ und als
  `softwareVersion` in den strukturierten Daten.
- Neue Releases erscheinen erst mit dem nächsten Build.
- Schlägt der Abruf fehl, gelten die Standardwerte aus `src/lib/versions.ts` (Meetling 1.7, SKiB 5.7; Stand 2026-12-14). Ist dort keine Version eingetragen, bleibt bei SKiB die Zeile „Anmeldung“. Der Build bricht nicht ab.
- Optionale Variablen beim Build: `GITHUB_TOKEN` (höheres Rate-Limit, Pflicht bei privatem Repo),
  `VERSION_REPO_MEETLING` und `VERSION_REPO_SKIB` (anderes Repo als `owner/repo`), `SKIP_VERSION_FETCH=true`.

## Suchmaschinen und Sprachmodelle

| Env-Variable                       | Wann                                                         | Wirkung                                                                                                    |
| ---------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `ROBOTS_NOINDEX` (Laufzeit, nginx) | `true` auf Test- und Dev-Systemen (z. B. dev01)              | robots.txt sperrt alles, jede Antwort trägt `X-Robots-Tag: noindex, nofollow`                              |
| `SEO_ALLOW_AI_TRAINING` (Build)    | `false`, wenn Trainings-Crawler ausgeschlossen werden sollen | GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot und meta-externalagent bekommen `Disallow: /` |

### Passwortschutz (Basic Auth)

Für Test- und Vorschausysteme kann nginx die ganze Website mit Benutzername und Passwort schützen:

| Variable (Laufzeit, nginx) | Wert                                                             |
| -------------------------- | ---------------------------------------------------------------- |
| `BASIC_AUTH_USER`          | Benutzername (ohne Doppelpunkt)                                  |
| `BASIC_AUTH_PASSWORD`      | Passwort, nur als Secret                                         |
| `BASIC_AUTH_REALM`         | optional, Text im Anmeldedialog (Standard „Geschützter Bereich“) |

- Beide gesetzt: Jede Anfrage braucht die Zugangsdaten, außer `/healthz` (Health-Checks).
- Keiner gesetzt: kein Passwortschutz (Standard).
- Nur einer gesetzt: Der Container startet nicht, damit das System nicht versehentlich offen ist.

`docker/05-basic-auth.envsh` erzeugt beim Start einen SHA-512-Hash in `/tmp/nginx-auth/htpasswd` und entfernt das
Klartext-Passwort aus der Umgebung von nginx. Die Zugangsdaten werden nicht an oauth2-proxy und Chat-Proxy
weitergereicht. Für Testsysteme zusätzlich `ROBOTS_NOINDEX=true` setzen. Kubernetes:

```bash
kubectl create secret generic website-basic-auth --from-literal=password='<Passwort>'
kubectl set env deployment/website -c website BASIC_AUTH_USER=vorschau ROBOTS_NOINDEX=true
kubectl set env deployment/website -c website --from=secret/website-basic-auth --prefix=BASIC_AUTH_ --keys=password
```

Der letzte Befehl legt `BASIC_AUTH_PASSWORD` aus dem Secret an.

Standard ist `ROBOTS_NOINDEX=false` und Training erlaubt. Suchmaschinen und KI-Assistenten, die mit
Quellenangabe antworten (Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot, …), dürfen immer lesen.

### Library einrichten

1. Library anlegen: in der Mistral-Konsole unter „Libraries“ (auch „Index a website“) oder per API
   `POST https://api.mistral.ai/v1/libraries` mit `{"name": "h2-invent Website"}`.
2. Inhalte hochladen, z. B. `https://h2-invent.com/llms-full.txt` (Volltext aller öffentlichen Seiten):
   `POST /v1/libraries/<library_id>/documents` mit dem Formularfeld `file`.
3. Warten, bis `GET /v1/libraries/<library_id>/documents/<document_id>/status` „Completed“ meldet.
4. Library-ID als `MISTRAL_LIBRARY_IDS` beim Chat-Proxy setzen. Eine Library aus Vibe muss ein Org-Admin mit der
   Organisation teilen, sonst findet die API sie nicht.

Fehler von Mistral stehen mit Status, Code und Meldung im Log des Proxys (`docker logs`), die Fragen nicht.
Beim Start schreibt der Proxy Betriebsart, Library-IDs, Länge des Schlüssels und erlaubte Herkunft ins Log.
Werte in einer `env_file` ohne Anführungszeichen schreiben; der Proxy entfernt sie zur Sicherheit trotzdem.
