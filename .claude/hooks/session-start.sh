#!/usr/bin/env bash
# Prepares a Claude Code cloud session: installs RTK and the project dependencies.
# Does nothing on your own machine.
set -euo pipefail

[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

RTK_VERSION=v1.4.0

install_rtk() {
  command -v rtk >/dev/null && return

  local target checksum
  case "$(uname -m)" in
    x86_64)
      target=x86_64-unknown-linux-musl
      checksum=de84bd34266d0bcf78b7a33c94e603611ad29df3eacf8cc24cec411466d141c9
      ;;
    aarch64)
      target=aarch64-unknown-linux-musl
      checksum=ecea6d948997175637c118f5a083353276cd7f5e9e83b14bf687083121473167
      ;;
    *) return 1 ;;
  esac

  local dir=/usr/local/bin
  if [ ! -w "$dir" ]; then
    dir="$HOME/.local/bin"
    mkdir -p "$dir"
    echo "export PATH=\"$dir:\$PATH\"" >>"${CLAUDE_ENV_FILE:-/dev/null}"
  fi

  local tmp
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/rtk.tar.gz" \
    "https://github.com/rtk-ai/rtk/releases/download/$RTK_VERSION/rtk-$target.tar.gz"
  echo "$checksum  $tmp/rtk.tar.gz" | sha256sum -c --quiet
  tar -xzf "$tmp/rtk.tar.gz" -C "$tmp" rtk
  install -m 755 "$tmp/rtk" "$dir/rtk"
  rm -rf "$tmp"
}

# A failed RTK download should not stop the session from being usable.
install_rtk >&2 || echo "RTK could not be installed, continuing without it." >&2

cd "$CLAUDE_PROJECT_DIR"
pnpm install --frozen-lockfile >&2
pnpm build:shared >&2
