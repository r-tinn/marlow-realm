#!/bin/zsh
set -eu
cd "${0:A:h}"
url=http://localhost:4173/
if /usr/bin/curl -fsS --max-time 2 "$url" 2>/dev/null | /usr/bin/grep -q '<title>Marlow • The Restless Bell</title>'; then
  /usr/bin/open "$url"
  exit 0
fi
runtime="$(command -v node || true)"
for candidate in "$runtime" /opt/homebrew/bin/node /usr/local/bin/node "/Applications/ChatGPT.app/Contents/Resources/node" "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"; do
  if [[ -x "$candidate" && -f "$candidate" ]]; then
    runtime="$candidate"
    break
  fi
done
if [[ ! -x "$runtime" || ! -d node_modules/ws ]]; then
  echo 'Marlow needs Node 20 or later and its ws dependency. Read README.md for setup.'
  exit 1
fi
echo 'Keep this window open while playing. Press Control-C to save and stop the world.'
( for attempt in {1..20}; do
  sleep 0.3
  if /usr/bin/curl -fsS "$url" 2>/dev/null | /usr/bin/grep -q '<title>Marlow • The Restless Bell</title>'; then
    /usr/bin/open "$url"
    break
  fi
done ) &
exec "$runtime" server.js
