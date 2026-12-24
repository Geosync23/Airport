#!/bin/bash
# save.sh "message" file...   commits only the named files and pushes. Safe with several workers in the same folder.
cd "$(dirname "$0")/.." || exit 1; m="$1"; shift
exec 9>/tmp/pb_git.lock; flock 9
git add -- "$@" && git commit -q -m "$m

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01GKuymm3u8h84ymNFiGPQYJ" -- "$@" && git push -q origin main 2>&1 | grep -v "^remote" ; git log --oneline | head -1
