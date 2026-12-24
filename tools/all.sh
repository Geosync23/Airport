#!/bin/bash
# all.sh job... : plays each job to its end with the autopilot (two at a time), one line per job
one(){ PB_SLOTS=5 STUCK=200 timeout 900 node gm.js $1 '{}' 1200 > r_$1.txt 2>&1; e=$(grep -c "rror:\|FAILED\|STUCK" r_$1.txt); echo "$1 | bad lines $e | $(grep -v '^errors' r_$1.txt | tail -1 | cut -c1-200)"; }
export -f one; printf '%s\n' "$@" | xargs -P2 -I{} bash -c 'one {}'
