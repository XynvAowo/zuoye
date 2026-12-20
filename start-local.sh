#!/usr/bin/env bash
# FAB V10.1 — local HTTP server.
# IMPORTANT: do not double-click index.html (file://). ES modules, GLTFLoader
# and browser CORS rules require an HTTP origin. See README-V10.1.md.
set -e
PORT="${1:-4173}"
cd "$(dirname "$0")"
echo "FAB V10.1 -> http://127.0.0.1:${PORT}/#/start"
echo "Press Ctrl+C to stop the server."
if command -v python3 >/dev/null 2>&1; then
  python3 -m http.server "$PORT" --bind 127.0.0.1
elif command -v python >/dev/null 2>&1; then
  python -m http.server "$PORT" --bind 127.0.0.1
else
  echo "Python 3 is required to serve the project." >&2
  exit 1
fi
