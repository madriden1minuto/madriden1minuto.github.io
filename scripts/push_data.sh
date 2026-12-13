#!/usr/bin/env bash
# Publica SOLO los datos (live, gratis, alerts, fuel) en la rama «data». No toca la web, así GitHub Pages no se reconstruye cada 10 min.
set -e
tmp=$(mktemp -d)
for f in live gratis alerts fuel; do [ -s "docs/data/$f.json" ] && cp "docs/data/$f.json" "$tmp/"; done
cd "$tmp"
git init -q -b data
git config user.name "madrid-ahora-bot"
git config user.email "actions@users.noreply.github.com"
git add -A
git commit -qm "datos $(date -u +%F' '%H:%M)"
git push -qf "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" data
