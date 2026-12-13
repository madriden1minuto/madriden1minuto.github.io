#!/usr/bin/env bash
# Publica docs/ en la rama gh-pages (un solo commit, rápido). Pone versión a CSS/JS para que los móviles no usen copias viejas.
set -e
V=$(git rev-parse --short HEAD 2>/dev/null || date +%s)
tmp=$(mktemp -d)
cp -r docs/. "$tmp"/
find "$tmp" -name "*.html" -exec sed -i "s/__V__/$V/g" {} +
sed -i "s/ma-v1/ma-$V/" "$tmp/sw.js"
cd "$tmp"
git init -q -b gh-pages
git config user.name "madrid-ahora-bot"
git config user.email "actions@users.noreply.github.com"
git add -A
git commit -qm "web $V $(date -u +%F' '%H:%M)"
git push -qf "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" gh-pages
