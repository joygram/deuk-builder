#!/usr/bin/env bash
set -euo pipefail
REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
CONF_DIR="$HOME/.config/deuk-build-agent"
OS="$(uname -s)"
PORT="${BUILD_AGENT_PORT:-8790}"
have() { command -v "$1" >/dev/null 2>&1; }
say() { printf '%s\n' "$*"; }
AGENT_SERVICE=deuk-build-agent
AGENT_PATTERN='cli[.]mjs serve'
AGENT_COMMAND='"'"$(command -v node)"'" "'"$REPO_DIR"'/cli.mjs" serve'
source "$REPO_DIR/src/service.sh"
