# oauth2-proxy einrichten

oauth2-proxy meldet Besucher über Keycloak an. nginx im Website-Container fragt ihn per `auth_request`, bevor es
geschützte Seiten ausliefert. oauth2-proxy liefert selbst keine Seiten aus (`upstreams = ["static://202"]`), er
beantwortet nur die Frage „angemeldet und berechtigt?“.

| Bereich                         | Anfrage von nginx an oauth2-proxy         | Ergebnis                                                       |
| ------------------------------- | ----------------------------------------- | -------------------------------------------------------------- |
| `/protect/<gruppe>/`            | `/oauth2/auth?allowed_groups=<gruppe>`    | nur Mitglieder der Keycloak-Gruppe                             |
| `/tools/konfigurator/`          | `/oauth2/auth` (ohne Gruppe)              | jede angemeldete Person; die Berechtigung prüft `zugriff.json` |
| `/api/theme/`                   | `/oauth2/auth` (ohne Gruppe)              | wie oben; nginx gibt die E-Mail aus oauth2-proxy weiter        |
| `/oauth2/…` (Anmeldung, Logout) | wird direkt an oauth2-proxy durchgereicht | Anmeldung, Callback, Abmeldung, Name für die Anmeldeleiste     |

```
Browser ──► Ingress ──► nginx (Website) ──auth_request──► oauth2-proxy ──► Keycloak
                          │                                   │
                          └── liefert Seite aus ◄── 202 ──────┘   (401 → Anmeldung, 403 → kein Zugriff)
```

Die Konfiguration liegt in `deploy/oauth2-proxy/oauth2-proxy.cfg`. Beispiele: `deploy/kubernetes/website-mit-oauth2-proxy.yaml`
(Sidecar) und `deploy/compose/docker-compose.yml` (eigener Dienst).

## 1. Keycloak: Client anlegen

Im Realm (z. B. `h2-invent`) unter **Clients → Create client**:

1. **General settings:** Client type „OpenID Connect“, Client ID `h2-invent-website`.
2. **Capability config:** „Client authentication“ **an** (vertraulicher Client), nur „Standard flow“ an,
   „Direct access grants“ aus.
3. **Login settings:**
   - Valid redirect URIs: `https://h2-invent.com/oauth2/callback`
   - Valid post logout redirect URIs: `https://h2-invent.com/*`
   - Web origins: leer lassen
4. **Advanced → Advanced settings:** „Proof Key for Code Exchange Code Challenge Method“ `S256`.
5. **Credentials:** Client-Secret kopieren (wird `OAUTH2_PROXY_CLIENT_SECRET`, nur als Secret ablegen).

Für Test- und Vorschausysteme (z. B. dev01) die Adressen entsprechend ergänzen oder einen eigenen Client anlegen.

## 2. Keycloak: Mapper

Unter **Clients → h2-invent-website → Client scopes → h2-invent-website-dedicated → Add mapper → By configuration**:

| Mapper           | Einstellungen                                                                                                  | Wofür                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Group Membership | Name `groups`, Token Claim Name `groups`, „Full group path“ **aus**, in ID-Token, Access-Token und Userinfo an | Gruppenprüfung für `/protect/<gruppe>/`      |
| Audience         | Name `audience`, Included Client Audience `h2-invent-website`, in ID-Token und Access-Token an                 | von oauth2-proxy für keycloak-oidc empfohlen |

„Full group path“ muss aus sein, sonst heißt die Gruppe `/partner` statt `partner` und passt nicht zum Ordnernamen.

## 3. Keycloak: Benutzer und Gruppen

1. **Gruppen** anlegen, die genau wie die Ordner im Content-Repo heißen: `protect/partner/` → Gruppe `partner`.
   Kleinbuchstaben, Ziffern und Bindestrich.
2. **Benutzer** anlegen und den Gruppen zuordnen.
3. **E-Mail-Adresse** jedes Benutzers eintragen und „Email verified“ setzen. Ohne bestätigte Adresse lehnt
   oauth2-proxy die Anmeldung ab. Für den Theme-Konfigurator ist die E-Mail-Adresse zugleich die Identität, die
   gegen `zugriff.json` geprüft wird.
4. Kunden für den Theme-Konfigurator brauchen **keine** Gruppe, nur ein Konto mit bestätigter E-Mail-Adresse.

## 4. Secrets erzeugen

```bash
# Cookie-Secret: genau 32 Byte, URL-sicher
openssl rand -base64 32 | tr -- '+/' '-_'

kubectl create secret generic website-oauth2-proxy \
  --from-literal=client-secret='<Client-Secret aus Keycloak>' \
  --from-literal=cookie-secret='<Ausgabe von openssl oben>'

kubectl create configmap website-oauth2-proxy \
  --from-file=oauth2-proxy.cfg=deploy/oauth2-proxy/oauth2-proxy.cfg
```

Secrets nie ins Repo, ins Image oder in Logs. Ein neues Cookie-Secret meldet alle Besucher ab.

## 5. oauth2-proxy-Container

Image: `quay.io/oauth2-proxy/oauth2-proxy` per Digest (Version steht im Kommentar in den Beispielen),
Start mit `--config=/etc/oauth2-proxy/oauth2-proxy.cfg` (ConfigMap aus Schritt 4).

| Env-Variable                      | Wert                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------- |
| `OAUTH2_PROXY_OIDC_ISSUER_URL`    | `https://<keycloak>/realms/<realm>`                                                         |
| `OAUTH2_PROXY_CLIENT_ID`          | `h2-invent-website`                                                                         |
| `OAUTH2_PROXY_REDIRECT_URL`       | `https://h2-invent.com/oauth2/callback` (öffentliche Adresse der Website)                   |
| `OAUTH2_PROXY_BACKEND_LOGOUT_URL` | `https://<keycloak>/realms/<realm>/protocol/openid-connect/logout?id_token_hint={id_token}` |
| `OAUTH2_PROXY_TRUSTED_PROXY_IPS`  | Sidecar: `127.0.0.1/32`; eigener Service: Pod-Netz der Website-Pods                         |
| `OAUTH2_PROXY_CLIENT_SECRET`      | aus Secret `website-oauth2-proxy`, Schlüssel `client-secret`                                |
| `OAUTH2_PROXY_COOKIE_SECRET`      | aus Secret `website-oauth2-proxy`, Schlüssel `cookie-secret`                                |

Fest in `oauth2-proxy.cfg` und nicht ändern:

| Einstellung                                                                             | Warum                                                                           |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `provider = "keycloak-oidc"`, `oidc_groups_claim = "groups"`                            | liest die Gruppen aus dem Mapper aus Schritt 2                                  |
| `code_challenge_method = "S256"`                                                        | PKCE                                                                            |
| `upstreams = ["static://202"]`                                                          | oauth2-proxy liefert keine Inhalte aus, nur Ja/Nein                             |
| `set_xauthrequest = true`                                                               | gibt `X-Auth-Request-Email` an nginx zurück; der Theme-Konfigurator braucht das |
| `reverse_proxy = true`                                                                  | glaubt `X-Forwarded-*` nur von `OAUTH2_PROXY_TRUSTED_PROXY_IPS`                 |
| `email_domains = ["*"]`                                                                 | jede Domain; wer was darf, entscheiden Gruppen bzw. `zugriff.json`              |
| Cookie `_h2_protect`, `secure`, `httponly`, `samesite=lax`, 8 h, Erneuerung alle 15 min | Sitzung, technisch notwendig                                                    |
| Pfad-Präfix `/oauth2` (Standard)                                                        | nginx erwartet `/oauth2/auth`, `/oauth2/start`, `/oauth2/callback`              |

## 6. Website-Container (nginx)

| Env-Variable            | Wert                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `OAUTH2_PROXY_UPSTREAM` | Sidecar: nichts setzen (Standard `127.0.0.1:4180`); eigener Service: `oauth2-proxy:4180` |

nginx löst die Adresse beim Start auf. Ein Name, den es dann nicht gibt, verhindert den Start
(`host not found in upstream`). Ist oauth2-proxy später nicht erreichbar, antwortet nginx auf geschützte Seiten
mit 500 und liefert nichts aus.

## 7. Betriebsvarianten

**A) Sidecar (empfohlen, Beispiel `deploy/kubernetes/website-mit-oauth2-proxy.yaml`):** oauth2-proxy läuft im
selben Pod wie nginx. Keine Netzfreigabe nötig, `OAUTH2_PROXY_UPSTREAM` bleibt leer,
`OAUTH2_PROXY_TRUSTED_PROXY_IPS=127.0.0.1/32`.

**B) Eigener Deployment und Service:** Service `oauth2-proxy` auf Port 4180, im Website-Container
`OAUTH2_PROXY_UPSTREAM=oauth2-proxy:4180`. Nur die Website darf ihn erreichen:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: oauth2-proxy
spec:
  podSelector:
    matchLabels: { app: oauth2-proxy }
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector:
            matchLabels: { app: website }
      ports:
        - { port: 4180, protocol: TCP }
```

**C) Docker Compose (Beispiel `deploy/compose/docker-compose.yml`):** wie B, Dienstname `oauth2-proxy`.

**D) Docker Swarm:** Konfiguration als Swarm-Config, Secrets als Swarm-Secrets (Dateien statt Env):

```bash
# Secrets ohne Zeilenumbruch anlegen (sonst „cookie_secret … is 45 bytes“)
openssl rand -base64 32 | tr -- '+/' '-_' | tr -d '\n' | docker secret create oauth2_cookie_secret -
printf '%s' '<Client-Secret aus Keycloak>' | docker secret create oauth2_client_secret -
```

```yaml
configs:
  oauth2_proxy_cfg:
    file: ./oauth2-proxy.cfg # Kopie von deploy/oauth2-proxy/oauth2-proxy.cfg
secrets:
  oauth2_client_secret: { external: true }
  oauth2_cookie_secret: { external: true }
services:
  oauth-proxy:
    image: quay.io/oauth2-proxy/oauth2-proxy@sha256:<Digest wie in deploy/compose/docker-compose.yml>
    command:
      - --config=/etc/oauth2-proxy/oauth2-proxy.cfg
      - --client-secret-file=/run/secrets/oauth2_client_secret
      - --cookie-secret-file=/run/secrets/oauth2_cookie_secret
    configs:
      - { source: oauth2_proxy_cfg, target: /etc/oauth2-proxy/oauth2-proxy.cfg }
    secrets: [oauth2_client_secret, oauth2_cookie_secret]
    environment:
      OAUTH2_PROXY_OIDC_ISSUER_URL: https://<keycloak>/realms/<realm>
      OAUTH2_PROXY_CLIENT_ID: h2-invent-website
      OAUTH2_PROXY_REDIRECT_URL: https://<website>/oauth2/callback
      OAUTH2_PROXY_BACKEND_LOGOUT_URL: https://<keycloak>/realms/<realm>/protocol/openid-connect/logout?id_token_hint={id_token}
      # Netzadresse, nicht Host-Adresse: 10.108.0.0/24, nicht 10.108.0.1/24
      OAUTH2_PROXY_TRUSTED_PROXY_IPS: <Overlay-Netz der Website, z. B. 10.108.0.0/24>
  website:
    environment:
      OAUTH2_PROXY_UPSTREAM: oauth-proxy:4180 # Dienstname im Stack
```

Das Overlay-Netz zeigt `docker network inspect <stack>_default --format '{{(index .IPAM.Config 0).Subnet}}'`.

In allen Varianten leitet der Ingress **alles** an nginx weiter, auch `/oauth2/…`. oauth2-proxy wird nie direkt
veröffentlicht.

## 8. Prüfen

```bash
SITE=https://h2-invent.com
# Ohne Anmeldung: Weiterleitung zur Anmeldung (302 auf /oauth2/start…)
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "$SITE/protect/partner/"
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "$SITE/tools/konfigurator/"
# API ohne Anmeldung: 401 als JSON
curl -s -w ' %{http_code}\n' "$SITE/api/theme/session"
# oauth2-proxy selbst (Sidecar): OK
kubectl exec deploy/website -c website -- wget -qO- http://127.0.0.1:4180/ping
```

Danach im Browser: `/protect/partner/` mit einem Mitglied der Gruppe (Seite erscheint), mit einem anderen Konto
(„Kein Zugriff“), `/tools/konfigurator/` (Begrüßung mit der angemeldeten E-Mail-Adresse), „Abmelden“ (zurück zur
Startseite, auch in Keycloak abgemeldet).

## 9. Fehlersuche

Erst ins Log von nginx schauen (`kubectl logs deploy/website -c website`), dann ins Log von oauth2-proxy.

| Symptom                                                                                                | Ursache                                                                           | Lösung                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 500 auf `/protect/…`, `/tools/konfigurator/`, `/api/theme/`; Log `auth request unexpected status: 502` | nginx erreicht oauth2-proxy nicht                                                 | `OAUTH2_PROXY_UPSTREAM`, Pod-Status, NetworkPolicy prüfen (Schritt 6 und 7)                                                                                       |
| 500, Log `auth request unexpected status: 404`                                                         | oauth2-proxy mit anderem Pfad-Präfix                                              | Standard `/oauth2` verwenden                                                                                                                                      |
| nginx startet nicht: `host not found in upstream`                                                      | Name in `OAUTH2_PROXY_UPSTREAM` beim Start nicht auflösbar                        | Service anlegen bzw. oauth2-proxy zuerst starten                                                                                                                  |
| Anmeldung bei Keycloak klappt, danach 502; nginx-Log `upstream sent too big header`                    | Sitzungscookie mit Keycloak-Tokens ist größer als die nginx-Puffer                | Image mit größeren Puffern (ab PR #37) verwenden                                                                                                                  |
| Keycloak meldet „Invalid parameter: redirect_uri“                                                      | `OAUTH2_PROXY_REDIRECT_URL` fehlt in „Valid redirect URIs“                        | Adresse in Keycloak exakt eintragen (Schritt 1)                                                                                                                   |
| Nach der Anmeldung 500 von oauth2-proxy, Log nennt eine nicht bestätigte E-Mail                        | E-Mail-Adresse in Keycloak nicht bestätigt                                        | „Email verified“ setzen (Schritt 3)                                                                                                                               |
| Nach der Anmeldung „Kein Zugriff“ (403) auf `/protect/…`                                               | Gruppe fehlt im Token oder heißt anders                                           | Mapper „Full group path“ aus, Gruppenname gleich Ordnername (Schritt 2 und 3)                                                                                     |
| Endlose Weiterleitung zur Anmeldung                                                                    | Cookie wird nicht gesetzt: Website läuft ohne HTTPS (`cookie_secure`)             | nur über HTTPS aufrufen; lokal steht `OAUTH2_PROXY_COOKIE_SECURE=false` in `deploy/dev`                                                                           |
| oauth2-proxy startet nicht: „missing setting for email validation: email-domain …“                     | Konfigurationsdatei nicht geladen (`--config` fehlt oder Datei nicht eingebunden) | `--config=/etc/oauth2-proxy/oauth2-proxy.cfg` und Datei einbinden (Schritt 5, Variante D); ohne Datei fehlen auch Provider, `static://202` und `set_xauthrequest` |
| oauth2-proxy startet nicht: „trusted_proxy_ips[0] (10.108.0.1/24) could not be recognized“             | CIDR mit Host-Adresse statt Netzadresse                                           | Netzadresse angeben: `10.108.0.0/24`                                                                                                                              |
| oauth2-proxy startet nicht: „cookie_secret from file … is 45 bytes“                                    | Secret-Datei endet mit Zeilenumbruch                                              | Secret ohne Zeilenumbruch neu anlegen (Variante D)                                                                                                                |
| oauth2-proxy startet nicht: „cookie_secret must be 16, 24, or 32 bytes“                                | Cookie-Secret falsch erzeugt                                                      | neu erzeugen wie in Schritt 4                                                                                                                                     |
| „Unable to verify OIDC token“ oder „audience“ im Log                                                   | Audience-Mapper fehlt oder Issuer-URL falsch                                      | Mapper aus Schritt 2, `OAUTH2_PROXY_OIDC_ISSUER_URL` ohne `/auth` und ohne Schrägstrich am Ende                                                                   |
| Theme-Konfigurator: „nicht freigeschaltet“ trotz Anmeldung                                             | E-Mail-Adresse bzw. Domain fehlt in `zugriff.json`                                | Eintrag in `zugriff.json` (siehe [theme-konfigurator.md](theme-konfigurator.md))                                                                                  |

## Lokal testen

`deploy/dev/docker-compose.yml` startet Keycloak (Realm `h2-dev` aus `deploy/dev/realm-h2-dev.json` mit Gruppen-Mapper), oauth2-proxy und nginx. Anleitung und Testkonten: [betrieb.md](betrieb.md#lokal-entwickeln).
