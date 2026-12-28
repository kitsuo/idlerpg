#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-8080}"
DIR="$(cd "$(dirname "$0")/web" && pwd)"

echo "Serveur Valbrume démarré sur le port $PORT :"
echo "  Ordinateur : http://localhost:$PORT"
if command -v hostname >/dev/null 2>&1; then
  IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
  if [ -n "${IP:-}" ]; then
    echo "  Smartphone (même Wi-Fi) : http://$IP:$PORT"
  fi
fi

python3 - "$DIR" "$PORT" <<'PY'
import functools
import http.server
import mimetypes
import sys

directory, port = sys.argv[1], int(sys.argv[2])
mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("application/manifest+json", ".webmanifest")

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=directory)
with http.server.ThreadingHTTPServer(("0.0.0.0", port), handler) as httpd:
    httpd.serve_forever()
PY
