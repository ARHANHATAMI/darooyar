#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
REPO=ARHANHATAMI/darooyar
gh auth status >/dev/null 2>&1 || gh auth login --web
gh auth setup-git
[ -d .git ] || git init
git add .
git diff --cached --quiet || git commit -m "feat: initial release of darooyar"
git branch -M main
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
git push -u origin main
gh repo edit "$REPO" --description "یادآور فارسی دارو (PWA) با اعلان Web Push" \
  --homepage "https://arhanhatami.github.io/darooyar/" \
  --add-topic pwa --add-topic persian --add-topic cloudflare-workers --add-topic web-push
gh api "repos/$REPO/pages" >/dev/null 2>&1 || \
  gh api -X POST "repos/$REPO/pages" -f 'source[branch]=main' -f 'source[path]=/docs' >/dev/null
echo "Done: https://arhanhatami.github.io/darooyar/"
