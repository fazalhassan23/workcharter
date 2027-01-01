#!/bin/sh
# Used by CI on a fresh stack: what was there at backup time comes back, and no more.
set -eu

deploy=$(cd "$(dirname "$0")" && pwd)
compose() { docker compose -f "$deploy/compose.yaml" "$@"; }
api=http://localhost:8080/api/v1
work=$(mktemp -d)
post() { curl --fail --silent -b "$work/cookies" -c "$work/cookies" -H 'Content-Type: application/json' -d "$2" "$api$1" >/dev/null; }

code=$(compose logs app | grep -o 'Setup code: [A-Za-z0-9_]*' | tail -1 | awk '{print $3}')
post /setup "{\"code\":\"$code\",\"organisationName\":\"Acme\",\"name\":\"Ada\",\"email\":\"ada@example.com\",\"password\":\"only used in CI\"}"
post /spaces '{"name":"Before"}'
compose exec -T app sh -c 'echo kept >/app/data/marker'

"$deploy/backup.sh" "$work/backup.tar.gz"
post /spaces '{"name":"After"}'
compose exec -T app rm /app/data/marker

"$deploy/restore.sh" "$work/backup.tar.gz" --yes
curl --fail --silent -b "$work/cookies" "$api/spaces" >"$work/spaces.json"
grep -q Before "$work/spaces.json"
if grep -q After "$work/spaces.json"; then exit 1; fi
compose exec -T app grep -q kept /app/data/marker
echo 'Backup and restore work'
rm -rf "$work"
