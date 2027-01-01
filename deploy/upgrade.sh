#!/bin/sh
# Backs up, fetches the newest version and starts it. The database is migrated as the
# app starts, and it does not start if that fails.
#   deploy/upgrade.sh
set -eu

# in braces so that the shell has read it all before git replaces this file
{
  deploy=$(cd "$(dirname "$0")" && pwd)
  "$deploy/backup.sh"
  git -C "$deploy" pull --ff-only
  docker compose -f "$deploy/compose.yaml" up -d --build --wait
  echo 'Upgraded'
  exit
}
