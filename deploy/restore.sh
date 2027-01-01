#!/bin/sh
# Replaces everything in this installation with what a backup holds.
#   deploy/restore.sh archive.tar.gz [--yes]
set -eu

deploy=$(cd "$(dirname "$0")" && pwd)
archive=${1:?usage: deploy/restore.sh archive.tar.gz [--yes]}
compose() { docker compose -f "$deploy/compose.yaml" "$@"; }

if [ "${2:-}" != --yes ]; then
  printf 'This replaces all current data with %s. Type yes to go on: ' "$archive"
  read -r answer
  [ "$answer" = yes ] || exit 1
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
# fails here, with nothing touched, if the archive is damaged
tar -C "$work" -xzf "$archive" database.dump files.tar

compose up -d --wait db
compose stop app
compose exec -T db dropdb -U workcharter --force workcharter
compose exec -T db createdb -U workcharter workcharter
compose exec -T db pg_restore -U workcharter --dbname=workcharter --exit-on-error <"$work/database.dump"
compose run --rm --no-deps -T app sh -c 'find /app/data -mindepth 1 -delete && tar -C /app/data -xf -' <"$work/files.tar"
compose up -d --wait app
echo 'Restored'
