#!/usr/bin/env bash
# Publica docs/ en la rama gh-pages como un único commit (rápido y sin historial pesado).
set -e
tmp=$(mktemp -d)
cp -r docs/. "$tmp"/
cd "$tmp"
git init -q -b gh-pages
git config user.name "madrid-ahora-bot"
git config user.email "actions@users.noreply.github.com"
git add -A
git commit -qm "web $(date -u +%F' '%H:%M)"
git push -qf "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" gh-pages
