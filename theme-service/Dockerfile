# syntax=docker/dockerfile:1
# Theme-Service: Theme-Konfigurator über einen LibreChat-Agenten, Pull Requests in Forgejo, E-Mails per SMTP.
# Mehrstufig: Abhängigkeiten und Prüfung in eigenen Stufen; das finale Image enthält nur Node, node_modules
# (ohne Dev-Pakete), den Quellcode und die Standardfragen, aber kein npm, keinen npm-Cache und keine Lockfiles.

# 1) Nur Produktionsabhängigkeiten installieren (ohne Install-Skripte)
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

# 2) Quellcode prüfen: Syntax aller Dateien und ob alle Module auflösbar sind
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY questions.default.json ./
COPY src/ ./src/
RUN for f in src/*.mjs; do node --check "$f"; done \
 && node -e "import('./src/handler.mjs').then(() => console.log('Module ok'))"

# 3) Laufzeit: npm/npx entfernen, nur das Nötige übernehmen
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*
WORKDIR /app
COPY --from=build --chown=root:root /app/node_modules ./node_modules
COPY --from=build --chown=root:root /app/questions.default.json ./
COPY --from=build --chown=root:root /app/src ./src
ENV NODE_ENV=production PORT=8082
USER node
EXPOSE 8082
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8082/healthz || exit 1
CMD ["node", "src/server.mjs"]
