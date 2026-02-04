#!/usr/bin/env bash
set -euo pipefail

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

if [[ -z "$(git status --porcelain)" ]]; then
  echo "No changes to commit."
  exit 0
fi

BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [[ "$BRANCH" == "HEAD" ]]; then
  echo "Detached HEAD; aborting auto-commit."
  exit 1
fi

if ! git remote get-url origin >/dev/null 2>&1; then
  echo "No 'origin' remote found; aborting."
  exit 1
fi

echo "Running tests..."
if ! npm test; then
  echo "Tests failed. Aborting commit/push."
  exit 1
fi

DATE=$(date +%Y-%m-%d)
MESSAGE=${HAL_COMMIT_MESSAGE:-"chore: daily progress ${DATE}"}

git add -A
git commit -m "$MESSAGE"

git push
