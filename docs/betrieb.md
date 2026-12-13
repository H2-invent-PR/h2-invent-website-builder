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

nginx fragt für jede Anfrage unter `/protect/<gruppe>/` per `auth_request` beim oauth2-proxy
`/oauth2/auth?allowed_groups=<gruppe>` an. Ist der Proxy nicht erreichbar, bleibt der Bereich gesperrt.

oauth2-proxy (Beispiel, Werte anpassen):

```
--provider=keycloak-oidc
--oidc-issuer-url=https://<keycloak>/realms/<realm>
--client-id=<client>
--email-domain=*
--oidc-groups-claim=groups
--reverse-proxy=true
--set-xauthrequest=true
--cookie-secure=true
--http-address=0.0.0.0:4180
```

`OAUTH2_PROXY_CLIENT_SECRET` und `OAUTH2_PROXY_COOKIE_SECRET` kommen ausschließlich aus einem
Kubernetes-Secret. Im Keycloak-Client braucht es einen Mapper, der die Gruppen als `groups` in das Token schreibt
(Gruppennamen ohne führenden Schrägstrich, passend zum Ordnernamen im Content-Repo).

## Releases

- `release.yml` berechnet den Tag mit `H2-invent/action-compute-tag` (Preview bei offenem PR, final nach Merge).
- Nach einem Merge nach `main` gibt es zusätzlich `latest` und einen Git-Tag.
- Ein Merge im Content-Repo löst `repository_dispatch` (`content-updated`) aus; das Image wird mit neuem Inhalt
  als `<letzte Version>-content.<run_id>` und `latest` gebaut.

## Einrichtung im Builder-Repo

| Typ      | Name                 | Wert                                                                       |
| -------- | -------------------- | -------------------------------------------------------------------------- |
| Variable | `CONTENT_REPO`       | z. B. `H2-invent/h2-invent-website-content`                                |
| Variable | `SITE_URL`           | `https://h2-invent.com`                                                    |
| Secret   | `CONTENT_REPO_TOKEN` | Fine-grained Token, nur Content-Repo, „Contents: read“                     |
| Secret   | `REGISTRY_USERNAME`  | Benutzer für `reg.h2-invent.com` (nur Push auf `h2-invent-website/nextjs`) |
| Secret   | `REGISTRY_PASSWORD`  | Passwort bzw. Token dazu                                                   |

Ohne `CONTENT_REPO_TOKEN` baut CI mit `content-sample/`.

## KI-Assistent

Die Website ruft `/api/chat` erst nach Zustimmung im Cookie-Hinweis auf. Der Chat-Proxy mit dem Mistral-Schlüssel
ist ein eigener Dienst und noch nicht Teil dieses Repos; bis dahin antwortet nginx mit 503.
Offene Entscheidung: welche Quellen der Assistent nutzt (nur öffentliche Inhalte oder zusätzlich interne).
