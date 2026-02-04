#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${1:-}" ]]; then
  echo "Usage: scripts/run-hal-once.sh <path-to-event.json>"
  exit 1
fi

npm run hal -- --input "$1"
