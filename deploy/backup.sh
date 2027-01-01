#!/bin/sh
# Saves the database and the attached files in one archive. The app is stopped while it
# runs, so that the two match.
#   deploy/backup.sh [archive.tar.gz]
set -eu

deploy=$(cd "$(dirname "$0")" && pwd)
archive=${1:-workcharter-$(date +%Y%m%d-%H%M%S).tar.gz}
compose() { docker compose -f "$deploy/compose.yaml" "$@"; }

work=$(mktemp -d)
trap 'rm -rf "$work"; compose up -d --wait app' EXIT

compose up -d --wait db
compose stop app
compose exec -T db pg_dump -U workcharter --format=custom workcharter >"$work/database.dump"
compose run --rm --no-deps -T app tar -C /app/data -cf - . >"$work/files.tar"
# the archive holds everything, password hashes included
(umask 077 && tar -C "$work" -czf "$archive" database.dump files.tar)
echo "Saved $archive"
