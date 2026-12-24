# For helpers

You are building one group of games for Puffin Bay Airport. Think of it as **your own game that will be released**: it needs a hook, mechanics you want to repeat, small beautiful animations, consequences and humour. Read `CLAUDE.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/GAMES.md`, `docs/TESTING.md` first, then the code you need (files have very long lines: use `cut -c` or `grep -o`).

- Work in `/home/user/airport` (everybody shares this folder). Create your own files; change shared files only with `python3 tools/edit.py FILE --py edits.py` (small exact replacements) and keep everything else working.
- Save often: `tools/save.sh "message" file1 file2` (commits only those files and pushes). Never commit files that belong to others, never use `git add -A`, `git stash`, `git checkout` or `git reset`: others have unsaved work in the same folder.
- Register new scripts in `index.html` at once, even as a stub that loads cleanly. If the page fails to start because of somebody else's file, wait a minute and retry; if it stays broken tell the lead.
- The machine has 4 cores for everybody. Keep browser runs short (under two minutes), no more than one at a time each. Simulation-only checks (`ap.js`) are cheap.
- Prefer simulation hooks (`H.take`, `sim.claim`, `plane.pilot`) over anything faked. If a hook is missing, add it to `sim.js` carefully and run `node ap.js 94 400` plus `node focus.js 300 1` afterwards.
- Look at real pictures of every scene, landscape and portrait (`tools/shots.js`), and fix what looks poor: clipping, floating things, text over text, dull framing.
- When done: every job and moment finishes on autopilot without errors, `docs/GAMES.md` has a row per job, `docs/PLAN.md` has your boxes ticked, all saved. Then report in under 250 words: what exists, what you checked, what is weak or unfinished, hooks you added.
- Do not touch the artifact, scheduled tasks or other sessions. Do not start further helpers. Stop only programs you started (never `pkill` by name).
