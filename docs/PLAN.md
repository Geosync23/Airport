# Plan and status

Live page: https://claude.ai/artifact/E5xf9F7WGcLxqKFffgdRbr (private to the owner; updated with patch-mode uploads of changed files).

## Goal of this round
One simulation, every job a proper game. See `DESIGN.md`.

## Base (lead)
- [x] Detail binding for any aircraft (`sim.focus`)
- [x] Pilot hooks, claimable jobs, `findFlight`, long arrivals, cruise (simulation side)
- [x] Remove the separate flight mode from `app.js` and `main.js`
- [x] Aircraft card buttons: inside, cockpit, cutaway, cutaway in place, work this flight
- [x] 3D cutaway in the real surroundings
- [x] Detailed aircraft painted in its airline's colours
- [x] Settings: invert up/down (on by default), sensitivity, view from above
- [x] Mini-game kit `AL.MG`, job registry `AL.JOBS`, career menu
- [x] Story of a Flight director

Hired on 24 December: seven helpers, briefs follow `docs/WORKERS.md`, each owns the files named below. If a helper is gone, restart it with the text of its line and WORKERS.md.

## Games
- [x] A Pilot (`m_pilot*.js`, `cockpit.js`, `flight.js`): assisted flying through `plane.pilot`, cockpit flows, clearance readback, engine start, challenges; moments 10 22 30 78 92 94 98 104 114
- [x] B Cabin (`cabin.js`, `skin.js`, `exterior.js`, `cutaway.js`, `m_crew.js`, `m_cabin*.js`): proportions, window eye line, airline colours on the detailed aircraft, text announcements, cabin crew game; moments 15 45 80 82 95 110 114
- [x] C Tower (`m_atc*.js`, `m_tower.js`: delivery, ground, tower, approach) then Maintenance (`m_eng*.js`: diagnosis, hangar, `AL.coldFlight`); moments 20 28 78 96, C 0-9, 66
- [x] D Ground crew (`m_ramp*.js`, `m_baghall.js`, `m_tug.js`, `m_hub.js`, `m_vehicles.js`): driving, marshalling, loading puzzle, fuel, bridge, pushback, bag hall machines, Turnaround boss; moments 35-62, 68, 70, 84-90
- [x] E Airport team (`m_team*.js`, `m_floor.js`, `m_open.js`, `m_wrongbag.js`): check-in, security, gate, coffee, lost and found, duty manager; moments 55 72 74 76
- [x] F Manager and campaign (`m_mgr*.js`, `m_iso.js`): schedule, contracts, staff, money, modules switched on chapter by chapter
- [x] G Traveller (`m_trav*.js`, story parts of `play.js`, `traveller.js`): repair One Flight Home on a real flight, six or more journeys in and out; moments 45/55 80 114

## State on 24 December, 22:35 UTC
All helpers finished. Everything was played to its end by the autopilot from a clean copy, without errors: every job, the eight journeys and the four kinds of Story of a Flight (`tools/all.sh JOB...`, `jr.js`, `storytest.js`).
Live page: version 1798151635-89a6, uploaded from commit f924835 (patch mode; upload every js file that differs, plus index.html; test from a clean `git worktree`).

Known weak spots:
- Nobody has played it on a real phone, and the sound has not been heard.
- Difficulty is tuned on an autopilot and simulated thumbs.
- Manager: with about 56 flights a third leave late; no unbroken campaign run yet.
- Trucks (fuel, food, water) can still be awkward for a clumsy driver near stands. Bag carts can briefly overlap in traffic.
- The older games Quick shift, On Time, Open All Hours and Burrow were kept as they were (Open All Hours retuned).

## Main menu (25 December, in progress)
The owner loves the main menu of the sister project (train station, `src/play/menu.js` and `guide.js` there) and wants the same structure here with an airport look:
home (watch, play, once more, how it works, settings) as a board over the living airport with a slow camera; Play asks what one feels like doing and leads to the games; every game has a printed sheet with three steps (pictogram and sentence), its choices, minutes and the start button; "How it works" is four pictures that explain that everything is real; Watch offers moments. Ours: `js/ap/guide.js` (words, pictograms), `js/ap/menu.js` (pages), hooked in from `play.js`.
- [ ] words for every game  - [ ] pages  - [ ] pictures both shapes  - [ ] every game starts from it  - [ ] upload

## Finish
- [x] Everything played by autopilot, old games included
- [x] Upload, documentation brought up to date, report to the owner

## Later
Station rework (owner is thinking).
