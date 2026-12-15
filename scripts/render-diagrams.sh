#!/bin/sh
# Renders every docs/diagrams/*.mmd to a PNG beside it, locally and for free.
# Uses Mermaid's own command-line tool with the installed Google Chrome.
# A syntax error stops the script and names the file.
set -eu
cd "$(dirname "$0")/.."
for f in docs/diagrams/*.mmd; do
  out="${f%.mmd}.png"
  printf 'Rendering %s ... ' "$f"
  npx -y @mermaid-js/mermaid-cli@11.4.2 -p scripts/puppeteer.json -i "$f" -o "$out" -b white -s 2 >/dev/null
  echo "ok"
done
