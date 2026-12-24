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

## Second round (helpers running)
Manager: second round done (one morning a day, quick calls, reasons page, chapters 2 to 6 and the ending run for real). Cabin: second round done (crowded aisle about 1.7 million triangles with shadows, before 3.7; medical emergency, seat puzzle, captions under the view buttons). Ground crew: driving feel, drivable service trucks. Airport team: done (days with grades, mistakes explained, cleaning team, police dog, camera in crowds, bag claim in the arrival story, Open All Hours retuned). Still in the first round: pilot, tower and maintenance, traveller.

Live page: checkpoint uploaded 24 December 17:11 UTC from commit 27711bf, version 1798132311-7304 (patch mode; upload every js file that differs, plus index.html; test from a clean `git worktree`, not from the shared folder).

## Finish
- [ ] Everything played by autopilot, old games included
- [ ] Upload, documentation brought up to date, report to the owner

## Later
Station rework (owner is thinking).
