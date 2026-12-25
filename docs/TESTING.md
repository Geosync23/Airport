# Testing

Run from `tools/`. `npm install` once.

| Tool | What it does |
|---|---|
| `node ap.js [passengers] [seconds]` | simulation only, prints counts each minute |
| `node focus.js [seconds]` | swaps the detailed aircraft around at random while the airport runs |
| `node focus2.js [seconds before departure]` | follows one departure with the detailed aircraft |
| `node late.js`, `lead.js`, `dep.js`, `rw.js`, `cross.js` | missed flights, busyness, departures, runway use, aircraft separation |
| `node jam.js`, `seam2.js`, `secx.js`, `air.js` | road traffic, people jumping at doors, security queues, air train |
| `node views.js name "view\|js" ...` | pictures of named views into `out/`, prints [triangles, draw calls, class] |
| `python3 montage.py name` | puts those pictures in one sheet, `out/nameg.png` |
| `node gm.js game '{}' seconds` | plays a game with its autopilot, no pictures |
| `node shots.js game 10,40,90 [name] [portrait]` | plays a game with its autopilot and takes pictures at those seconds |
| `node storytest.js turn 520 [group]` | Story of a Flight on autopilot (types: turn, dep, cold, arr) |
| `node moment.js "id1,id2" "1,4,9" [name] [portrait]` | plays moments one after another on one real flight, pictures at those seconds of each (`PIC=0` none, `SK=0.4` clumsy player, `IDLE=1` nobody plays) |
| `python3 sheet.py name [columns]` | every `out/nameNN.png` on one sheet, `out/name_s.png` |
| `node tris.js name "phase\|view\|js" ...` | triangles by part, picture and shadow pass, plus a picture. phase: `seated`, `land`, `air` or empty, a digit in front picks the airline. `UI=1` keeps the panels, `W` `H` size |
| `node hitch.js` | length of the frames around a change of the detailed aircraft, `script+drawing(uploads)` in ms (software drawing, so only compare) |
| `node cab.js` | pictures of the cabin from the aisle, seats and cutaway; a digit in front picks the airline |
| `node menu.js name "home\|play\|mood:sky\|game:tug\|how:0" [w] [h]` | pictures of the main menu, one per page |
| `node menutest.js part parts` | starts every game through the menu with real taps and leaves it again |
| `node mgr.js fast 34 good camp` | manager money check in seconds, with a stand-in world (players: good, idle, greedy, stuck = greedy until day 6 and then listens to the advice; camp or free). The number is days |
| `node mgr.js saves /folder` | plays the campaign quickly and keeps a saved game from the first morning of each chapter (ch1.json to ch6.json) |
| `node mgrmods.js /folder/ch2.json` | opens every module live in the real simulation, counts who uses it, lists people left over at the end of the day |
| `node mgr.js real 1 good camp 5 /folder/ch5.json` | the same rules over the real simulation, no browser: days, player, mode, seed, saved game |
| `node mgrshot.js name camp 1 "js:S.ui.act('begin');plan;staff;5"` | pictures of manager screens (1 = portrait); `SAVE=/folder/ch4.json` in front starts from a saved game |
| `node pl.js '{}' 680` | plays the One Flight Home story with the autopilot |

- `browser.js` is the shared browser harness. It sets `window.TEST=1`, so the page does not run by itself: call `AL.app.frame(dt)`. No more than 3 browsers run at once; others wait for a slot.
- Camera in a picture: `AL.air.cam` = `{t, d, yaw, pitch, goal}`; set `goal=null` first.
- Every game must have an autopilot (`bot`) so it can be tested without hands.
- Expect one warning about `three.min.js` being deprecated. It is harmless.

**Cannot be tested here:** a real phone, real graphics speed (this machine draws in software), and how anything sounds.

Healthy numbers: missed flights about 4 to 5 % of passengers, no errors, about 5,000 to 6,500 people.
