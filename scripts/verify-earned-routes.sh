#!/usr/bin/env bash
# GNU timeout and util-linux script provide an external hard wall bound and TTY.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v timeout >/dev/null
command -v script >/dev/null
export LONG_HUNGER_EARNED_GUARD=1
limit=${LONG_HUNGER_EARNED_WALL_SECONDS:-180}
[[ "$limit" =~ ^[1-9][0-9]*$ ]] || { echo 'Wall seconds must be a positive integer.' >&2; exit 2; }
mode=${1:-continuations}
if [[ "$mode" == fresh ]]; then
  echo 'Opt-in full fresh campaign; a wall timeout is INCOMPLETE, never a pass.' >&2
  timeout --signal=TERM --kill-after=5s "${limit}s" script -q -e -c 'env LONG_HUNGER_V023=release node --test tests/hunger-campaign.test.js' /dev/null
elif [[ "$mode" == continuations ]]; then
  for branch in cooperative dominion unified; do
    echo "Migrated earned continuation: $branch (wall limit ${limit}s)" >&2
    timeout --signal=TERM --kill-after=5s "${limit}s" script -q -e -c "node scripts/earned-continuation.mjs $branch" /dev/null
  done
else
  echo 'Usage: bash scripts/verify-earned-routes.sh [continuations|fresh]' >&2
  exit 2
fi
