#!/usr/bin/env bash
# Boots fake Gemini + the built API on dedicated ports, runs the smoke test, shuts down.
# Prereqs: Postgres running, backend/.env present (DB + JWT secrets), `npm run build`,
# fixtures (python3 test/make-fixtures.py /tmp/fixtures; needs reportlab + Pillow).
set -u
cd "$(dirname "$0")/.."
PORT=3100
for p in $PORT 4010; do
  if lsof -nP -iTCP:$p -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port $p is already in use. Stop whatever is using it (e.g. npm run start:dev) and retry."; exit 2
  fi
done
UPLOADS=$(mktemp -d)
node test/fake-gemini.mjs 4010 >/tmp/fake-gemini.log 2>&1 & FAKE_PID=$!
NODE_ENV=development PORT=$PORT GEMINI_API_KEY=test GEMINI_API_BASE_URL=http://localhost:4010/v1beta \
  GEMINI_MAX_RETRIES=2 STORAGE_LOCAL_PATH="$UPLOADS" node dist/main.js >/tmp/api.log 2>&1 & API_PID=$!
trap 'kill $FAKE_PID $API_PID 2>/dev/null; rm -rf "$UPLOADS"' EXIT
for i in $(seq 1 30); do curl -sf localhost:$PORT/health >/dev/null && break; sleep 1; done
kill -0 $API_PID 2>/dev/null || { echo "API failed to start:"; tail -20 /tmp/api.log; exit 1; }
API=http://localhost:$PORT/api/v1 node test/smoke.mjs; CODE=$?
echo "--- leftover files in uploads dir: $(ls "$UPLOADS" | wc -l)"
exit $CODE
