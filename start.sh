#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

export PROJECT_DIR
export PORT="${PORT:-3000}"
export OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime}"

STATIC_DIR="$PROJECT_DIR"
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  /usr/bin/time -p npm install --no-audit --no-fund
  if node -e "const p=require('./package.json'); process.exit(!(p.scripts&&p.scripts.build))"; then
    /usr/bin/time -p npm run build
  fi
  for candidate in "$PROJECT_DIR/dist" "$PROJECT_DIR/build" "$PROJECT_DIR/out"; do
    if [[ -f "$candidate/index.html" ]]; then
      STATIC_DIR="$candidate"
      break
    fi
  done
else
  STATIC_DIR="$PROJECT_DIR/dist"
  /usr/bin/time -p rm -rf "$STATIC_DIR"
  /usr/bin/time -p mkdir -p "$STATIC_DIR"
  /usr/bin/time -p cp -a "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"
fi

[[ -f "$STATIC_DIR/index.html" ]] || { echo "Static build missing index.html: $STATIC_DIR" >&2; exit 1; }

/usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
/usr/bin/time -p python3 - "$OPENCODE_WEB_DIR/deployment-output.json" "$PROJECT_DIR" "$STATIC_DIR" <<'PY'
import json, sys
with open(sys.argv[1], 'w', encoding='utf-8') as f:
    json.dump({'project': sys.argv[2], 'directory': sys.argv[3]}, f)
PY

if [[ "$STATIC_DIR" != "$PROJECT_DIR" ]]; then
  cd "$STATIC_DIR"
fi

# Serve in the foreground; the controller owns tmux/process supervision.
exec /usr/bin/time -p node "$RUNTIME_DIR/scripts/default-start.mjs"
