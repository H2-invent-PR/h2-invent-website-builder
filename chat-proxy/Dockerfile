# syntax=docker/dockerfile:1
# Chat-Proxy für den KI-Assistenten (Mistral). Keine Abhängigkeiten, nur Node-Bordmittel.
FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e
WORKDIR /app
COPY --chown=root:root src/ ./src/
ENV NODE_ENV=production PORT=8081
USER node
EXPOSE 8081
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8081/healthz || exit 1
CMD ["node", "src/server.mjs"]
