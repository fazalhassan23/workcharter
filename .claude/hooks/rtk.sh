#!/usr/bin/env bash
# Lets RTK shorten command output. Skipped when RTK is not installed.

command -v rtk >/dev/null || exit 0

input=$(cat)

# `rtk lint` runs ESLint, but this project lints with oxlint, so rewriting
# would report success without checking anything.
case "$input" in
  *lint*) exit 0 ;;
esac

printf '%s' "$input" | rtk hook claude
