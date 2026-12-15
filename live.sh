#!/usr/bin/env bash
# Fast refresh during games: pulls ESPN every INTERVAL seconds for MINUTES minutes
# and pushes data.json to the "data" branch, which the page reads directly.
# A newer run cancels this one, so overlapping schedules are fine.
set -euo pipefail
MINUTES="${MINUTES:-115}"
INTERVAL="${INTERVAL:-60}"

git config user.name "scoreboard-bot"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

work=$(mktemp -d)
if git fetch -q --depth 1 origin data 2>/dev/null; then
  git worktree add -q "$work" FETCH_HEAD
  git -C "$work" checkout -q -B data
else
  git worktree add -q --detach "$work"
  git -C "$work" checkout -q --orphan data
  git -C "$work" rm -rqf .
fi

end=$(( $(date +%s) + MINUTES * 60 ))
while :; do
  if node fetch.mjs > "$work/data.json.new"; then
    mv "$work/data.json.new" "$work/data.json"
    git -C "$work" add data.json
    git -C "$work" commit -qm "Scores $(date -u +%H:%M)" --amend 2>/dev/null || git -C "$work" commit -qm "Scores $(date -u +%H:%M)"
    git -C "$work" push -qf origin data
    echo "$(date -u +%H:%M:%S) pushed scores"
  else
    echo "$(date -u +%H:%M:%S) ESPN fetch failed, retrying next round"
  fi
  [ $(( $(date +%s) + INTERVAL )) -lt "$end" ] || break
  sleep "$INTERVAL"
done
