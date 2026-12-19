# syntax=docker/dockerfile:1
# Basis-Images per Digest gepinnt (Aktualisierung über Dependabot).
# node:26-alpine (LTS), nginxinc/nginx-unprivileged:1.30-alpine (stable)

FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 CI=true
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Inhalte liegen im Build-Kontext unter ./content (CI checkt das Content-Repo dort aus).
# Fehlt der Ordner, baut das Image mit content-sample.
ARG SITE_URL=https://h2-invent.com
# Release setzt true: ohne ./content (Checkout des Content-Repos) bricht der Build ab
ARG REQUIRE_CONTENT=false
ENV REQUIRE_CONTENT=${REQUIRE_CONTENT}
ENV SITE_URL=${SITE_URL}
# Build und Prüfung aller Seiten (SEO, GEO, LLM, CSP); Verstöße brechen den Build ab
RUN npm run build \
 && npm run test:export \
 && find out -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.json' -o -name '*.xml' -o -name '*.txt' -o -name '*.svg' -o -name '*.md' \) -size +512c \
      -exec gzip -k -9 -n {} \;

FROM nginxinc/nginx-unprivileged:1.30-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
# Standard-Konfiguration entfernen, eigene als Template (envsubst beim Start)
USER root
RUN rm -f /etc/nginx/conf.d/default.conf
COPY docker/nginx.conf /etc/nginx/templates/site.conf.template
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --chmod=755 docker/05-basic-auth.envsh /docker-entrypoint.d/05-basic-auth.envsh
COPY --from=build --chown=101:101 /app/out /usr/share/nginx/html
USER 101
# oauth2-proxy für /protect (Sidecar oder Service). Ohne erreichbaren Proxy bleibt /protect gesperrt.
ENV OAUTH2_PROXY_UPSTREAM=127.0.0.1:4180
# Chat-Proxy für den KI-Assistenten (Sidecar oder Service). Ohne ihn antwortet /api/chat mit 503.
ENV CHAT_PROXY_UPSTREAM=127.0.0.1:8081
# Theme-Service für /tools/konfigurator/ (eigener Container). THEME_GATEWAY_TOKEN gleich wie im Theme-Service (Secret).
ENV THEME_SERVICE_UPSTREAM=127.0.0.1:8082 THEME_GATEWAY_TOKEN=""
# Netz des Ingress/Reverse-Proxys, dem X-Forwarded-For geglaubt wird
ENV REAL_IP_FROM=127.0.0.1
# true auf Test- und Dev-Systemen: robots.txt sperrt alles, jede Antwort trägt X-Robots-Tag: noindex
ENV ROBOTS_NOINDEX=false
# Passwortschutz per Basic Auth: beide setzen (Passwort als Secret), sonst aus. Optional BASIC_AUTH_REALM.
ENV BASIC_AUTH_USER="" BASIC_AUTH_PASSWORD=""
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
