#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for screenshots}"

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
export CAPTURE_URL CAPTURE_DIR

cleanup() {
  # Close only the browser process owned by this capture invocation.
  if [[ -n "${CAPTURE_BROWSER_PID:-}" ]] && kill -0 "$CAPTURE_BROWSER_PID" 2>/dev/null; then
    kill "$CAPTURE_BROWSER_PID" 2>/dev/null || true
    wait "$CAPTURE_BROWSER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT HUP INT TERM

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
if [[ -f "$RUNTIME_DIR/scripts/default-capture.mjs" ]]; then
  set +e
  /usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
  status=$?
  set -e
else
  echo "Capture runtime not found: $RUNTIME_DIR/scripts/default-capture.mjs" >&2
  exit 1
fi

if [[ $status -ne 0 ]]; then
  exit "$status"
fi

[[ -s "$CAPTURE_DIR/final-desktop.png" && -s "$CAPTURE_DIR/final-mobile.png" ]] || {
  echo "Capture defect: one or both final screenshots are missing" >&2
  exit 1
}

exit 0
