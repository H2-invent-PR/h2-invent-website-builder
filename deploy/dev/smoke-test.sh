#!/bin/sh
# Schnelltest des geschützten Bereichs gegen die lokale Umgebung (docker compose -f deploy/dev/docker-compose.yml up).
# Ohne Anmeldung: Bereich leitet zur Anmeldung um, Pfad-Tricks enden mit 404.
set -eu
BASE="${BASE:-http://localhost:8080}"
fail=0
check() { # Pfad, erwarteter Status
  got=$(curl -s --path-as-is -o /dev/null -w '%{http_code}' "$BASE$1")
  if [ "$got" = "$2" ]; then echo "ok    $2  $1"; else echo "FEHLER $got (erwartet $2)  $1"; fail=1; fi
}
check /protect/partner/ 302
check /protect/partner/files/beispiel.txt 302
check /protect/partner 301
check /protect/kunden/../partner/ 404
check /protect/kunden/%2e%2e/partner/ 404
check /protect/kunden/..%2fpartner/ 404
check /protect/%70artner/ 404
check /zugriff-verweigert/ 200
exit $fail
