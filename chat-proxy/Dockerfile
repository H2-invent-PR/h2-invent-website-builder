# syntax=docker/dockerfile:1
# Chat-Proxy für den KI-Assistenten (Mistral). Keine Abhängigkeiten, nur Node-Bordmittel.
# Mehrstufig: Prüfung in eigener Stufe; das finale Image enthält nur Node und den Quellcode, kein npm.

# 1) Quellcode prüfen: Syntax aller Dateien und ob alle Module auflösbar sind
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
WORKDIR /app
COPY src/ ./src/
RUN for f in src/*.mjs; do node --check "$f"; done \
 && node -e "import('./src/handler.mjs').then(() => console.log('Module ok'))"

# 2) Laufzeit: npm/npx entfernen, nur den geprüften Quellcode übernehmen
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*
WORKDIR /app
COPY --from=build --chown=root:root /app/src ./src
ENV NODE_ENV=production PORT=8081
USER node
EXPOSE 8081
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8081/healthz || exit 1
CMD ["node", "src/server.mjs"]
