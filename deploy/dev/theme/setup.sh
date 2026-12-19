#!/bin/sh
# Richtet die lokale Forgejo-Instanz für den Theme-Konfigurator ein (nur Testwerte, nur lokal).
# - Admin h2admin, Organisation h2, privates Repo h2/themes mit geschütztem main (kein direkter Push)
# - Bot theme-bot mit Schreibrecht nur auf h2/themes und einem Token nur mit write:repository
# - Testdaten: zugriff.json, questions.json (Kopie von theme-service/questions.default.json) und ein vorhandenes Theme mit der Markierung GEHEIM-REPO-INHALT,
#   die nie im Chat oder beim Agenten auftauchen darf
set -eu
C="docker compose -f deploy/dev/docker-compose.yml -f deploy/dev/theme/docker-compose.yml"
F=http://localhost:3000
ADMIN=h2admin
APW=lokal-admin-lokal-admin
BOT=theme-bot
BPW=lokal-bot-lokal-bot
until curl -sf "$F/api/healthz" >/dev/null; do sleep 2; done

$C exec -T -u git forgejo forgejo admin user create --admin --username "$ADMIN" --password "$APW" \
  --email admin@h2-invent.test --must-change-password=false >/dev/null 2>&1 || true
api() { curl -sf -u "$ADMIN:$APW" -H 'content-type: application/json' "$@"; }

api -X POST "$F/api/v1/orgs" -d '{"username":"h2"}' >/dev/null || true
api -X POST "$F/api/v1/orgs/h2/repos" -d '{"name":"themes","auto_init":true,"default_branch":"main","private":true}' >/dev/null || true
api -X POST "$F/api/v1/admin/users" \
  -d "{\"username\":\"$BOT\",\"password\":\"$BPW\",\"email\":\"bot@h2-invent.test\",\"must_change_password\":false}" >/dev/null || true
api -X PUT "$F/api/v1/repos/h2/themes/collaborators/$BOT" -d '{"permission":"write"}' >/dev/null

b64() { printf '%s' "$1" | base64 | tr -d '\n'; }
ZUGRIFF='{"themes":{"musterstadt":{"emails":["partner-test@example.org"],"domains":[]},"geheim-kunde-xyz":{"emails":["nicht-vorhanden@example.org"],"domains":[]}}}'
THEME='{"organisation":"Alt","internerHinweis":"GEHEIM-REPO-INHALT","assets":{"logo":"logo.png"}}'
api -X POST "$F/api/v1/repos/h2/themes/contents" -d "{\"branch\":\"main\",\"message\":\"Testdaten\",\"files\":[
  {\"operation\":\"create\",\"path\":\"zugriff.json\",\"content\":\"$(b64 "$ZUGRIFF")\"},
  {\"operation\":\"create\",\"path\":\"questions.json\",\"content\":\"$(b64 "$(cat theme-service/questions.default.json)")\"},
  {\"operation\":\"create\",\"path\":\"themes/musterstadt/theme.json\",\"content\":\"$(b64 "$THEME")\"}]}" >/dev/null || true

# main schützen: niemand darf direkt pushen, Änderungen nur per Pull Request
api -X POST "$F/api/v1/repos/h2/themes/branch_protections" -d '{"rule_name":"main","enable_push":false}' >/dev/null || true

TOKEN=$(curl -sf -u "$BOT:$BPW" -H 'content-type: application/json' -X POST "$F/api/v1/users/$BOT/tokens" \
  -d "{\"name\":\"theme-service-$(date +%s)\",\"scopes\":[\"write:repository\"]}" | sed -n 's/.*"sha1":"\([^"]*\)".*/\1/p')
[ -n "$TOKEN" ] || { echo "Token konnte nicht angelegt werden" >&2; exit 1; }
printf 'FORGEJO_TOKEN=%s\n' "$TOKEN" > deploy/dev/theme/forgejo-token.env
echo "Forgejo eingerichtet: Repo h2/themes, main geschützt, Token in deploy/dev/theme/forgejo-token.env"
