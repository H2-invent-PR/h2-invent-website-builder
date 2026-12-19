# syntax=docker/dockerfile:1
# Theme-Service: Theme-Konfigurator über einen LibreChat-Agenten, Pull Requests in Forgejo, E-Mails per SMTP.
FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --chown=root:root src/ ./src/
ENV NODE_ENV=production PORT=8082
USER node
EXPOSE 8082
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8082/healthz || exit 1
CMD ["node", "src/server.mjs"]
