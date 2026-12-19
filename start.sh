#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)}"
PROJECT_DIR="$(cd "$PROJECT_DIR" && pwd)"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-${RUNNER_TEMP:-/tmp}/omgithub-web}"
export PROJECT_DIR PORT OPENCODE_WEB_DIR
cd "$PROJECT_DIR"

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed mkdir -p "$OPENCODE_WEB_DIR" "$PROJECT_DIR/dist"
run_timed npm install --ignore-scripts --no-audit --no-fund --package-lock=false
run_timed npm run build

# The deployment controller reads this worker metadata to publish the built static directory.
run_timed node -e 'const fs=require("node:fs"); const path=require("node:path"); const project=path.resolve(process.env.PROJECT_DIR); const directory=path.join(project,"dist"); fs.writeFileSync(path.join(process.env.OPENCODE_WEB_DIR,"deployment-output.json"), JSON.stringify({project,directory}));'

# Keep the static server in the foreground so the controller can supervise its lifetime.
run_timed python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
