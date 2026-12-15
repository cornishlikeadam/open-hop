#!/usr/bin/env bash
# lock-guard.sh — makes [LOCK-LOGIC], [LOCK <layer>] and the small-diff rule real instead of polite.
# Usage: tools/lock-guard.sh [base-ref]      (default base: origin/main)
# Reads .ui-locks in the repo root. Lines:
#   LOGIC <glob>            files that hold behaviour (state, data, API, tests). UI passes may never change them.
#   LOCK <layer> <glob>     files of a layer the owner typed [LOCK <layer>] for. Nobody edits them until [UNLOCK <layer>].
#   MAXLINES <n>            biggest allowed diff (added+removed lines). Default 300.
# Exit 1 on a violation. [SHIP] must run this and show its output.
set -euo pipefail
base="${1:-origin/main}"
cd "$(git rev-parse --show-toplevel)"
[ -f .ui-locks ] || { echo "no .ui-locks file"; exit 2; }
changed=$( { git diff --name-only "$base"...HEAD 2>/dev/null || true; git diff --name-only; git diff --name-only --cached; } | sort -u )
fail=0
while read -r kind a b; do
  case "$kind" in
    LOGIC) for f in $changed; do if [[ "$f" == $a ]]; then echo "LOGIC FILE CHANGED: $f  (matches $a)"; fail=1; fi; done ;;
    LOCK)  for f in $changed; do if [[ "$f" == $b ]]; then echo "LOCKED LAYER '$a' CHANGED: $f"; fail=1; fi; done ;;
  esac
done < <(grep -E '^(LOGIC|LOCK) ' .ui-locks || true)
max=$(grep -E '^MAXLINES ' .ui-locks | awk '{print $2}' | head -1); max=${max:-300}
lines=$( { git diff --numstat "$base"...HEAD 2>/dev/null || true; git diff --numstat; } | awk '{a+=$1+$2} END{print a+0}')
if [ "$lines" -gt "$max" ]; then echo "DIFF TOO BIG: $lines lines (limit $max). Split it."; fail=1; fi
if [ "$fail" = 0 ]; then echo "lock-guard: PASS ($(echo "$changed" | grep -c . || true) files, $lines lines)"; fi
exit $fail
