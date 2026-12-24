# Puffin Bay Airport: start here

A living 3D airport in one web page (three.js, plain scripts, no build step). About 6,000 simulated people, 30 gates, real procedures. It runs on a high-end phone. The airport simulation is the core; every game is a job or a story played INSIDE that one simulation.

Read in this order:
1. `docs/PLAN.md` - what is being built now, who owns what, the status checklist. **Update it whenever something is finished or decided.**
2. `docs/DESIGN.md` - what the owner wants, decisions taken, things they rejected.
3. `docs/ARCHITECTURE.md` - how the code works, coordinates, the simulation, file map.
4. `docs/GAMES.md` - how to add a job, story or mini-game, and the list of what exists.
5. `docs/TESTING.md` - tools, how to take pictures, limits of this environment.
6. `docs/HISTORY.md` - versions, past bugs and their causes.

## Rules
- One simulation only. A game never starts its own copy of a flight. It takes over a real job on a real flight and hands it back.
- No separate build. Every new script must be listed in `index.html` in load order.
- Shared files (`sim.js`, `play.js`, `app.js`, `main.js`, `index.html` and other people's files): change them with `python3 tools/edit.py FILE --py edits.py`, never by rewriting the whole file, because several workers may be editing.
- Invented brands and people only. No real airlines or companies.
- The repository is public: no personal details, no keys, no model names in code or commits.
- Player text: short, plain, sentence case. Phone first (touch), keyboard as well.
- Say what was not tested. A real phone and the sound cannot be tested here.
- Commit small, working steps to `main` and push.

## Quick check
```
cd tools && npm install            # three.js for the tests, once
node ap.js 94 300                  # simulation only, no browser
node views.js name "a_over" "seat" # pictures in tools/out/
```
