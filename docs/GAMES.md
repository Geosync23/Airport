# Games: how they are built

## The idea
Everything is a job in the live simulation. A **job** is a playable game in the menu. A **moment** is a short piece of real work (20 to 70 seconds) on a real flight. Jobs are made of moments plus whatever holds them together (a shift, money, a mystery, a score). Story of a Flight plays moments from every group on one flight. So: **write each mini-game as a moment, then use it in your job as well.**

What the owner will judge: is it fun by itself, does it have a real mechanic or something to work out, does it look beautiful, is it truly happening in the airport. "Walk there, press a button" is a failure. Each job may control differently.

## Files
Your own game: new files `js/ap/m_<name>.js`, added to `index.html` after `m_game.js` and before `m_story.js` (use `tools/edit.py`). Shared kit: `m_game.js`. Player, camera, menu: `play.js`. Director: `m_story.js`.

## A moment
```js
AL.moment({ id:'fuel', game:'ground', role:'Fueller', name:'Fill it up', line:'Six tonnes, not seven',
  dir:'D', order:60, weight:1,          // see the order table
  prep(ctx,H){ ctx.fuel=H.take('fuel',ctx.G, function*(G){ /* leave the usual end state */ }); }, // optional, called when a story is planned
  ready:ctx=>ctx.fuel.ready,            // the story waits (fast-forward) until this is true
  gone:ctx=>ctx.fl.shut,                // optional: too late, skip it
  make:(k,mg,H)=>({ *run(ctx){ ...; return {score:.8, note:'...'}; },  // score 0..1
     update(dt){}, camera(dt,pos,tgt,up,portrait){ return fov; }, ownCam:1, drive(dt){}, tap(x,y){}, drag(dx,dy){}, clock:()=>['12','left',.5,0], bot(dt,b){}, end(){ /* remove everything you added */ } }) });
```
Simple moments can use `run:function*(ctx,mg,H){...}` instead of `make`.
- `ctx`: `fl` (departure), `arr` (arrival, may be missing), `G` (gate), `plane` (live aircraft), `story` (true in Story of a Flight). When your own job plays a moment: `yield* H.play('fuel',{fl,arr,G,plane})`.
- `solo:1` keeps a moment out of stories. `key:1` always includes it. `hold:1` keeps the flight at the gate.
- `cap:200` limits how long (simulated seconds) a story waits for the moment before leaving it out (default 420).
- A moment must work for any flight, clean up after itself, and be finishable by the autopilot.
- `yield 2` waits 2 s, `yield ()=>test` waits for something, `yield* other()` runs another generator.

### Order table
Arrivals (`dir:'A'`): 10 descent, 15 cabin before landing, 20 approach clearance, 22 landing, 28 ground control taxi in, 30 taxi in, 35 marshalling, 38 chocks and power, 40 bridge, 45 goodbye at the door, 50 unload, 55 baggage claim side.
Departures (`dir:'D'`): 58 water and toilet service, 60 fuel, 62 catering, 64 cleaning, 66 walk-round or technician, 68 bag hall sorting, 70 load, 72 check-in, 74 security, 76 gate agent, 78 cockpit set-up and clearance, 80 passenger, 82 cabin during boarding, 84 late bags, 86 bridge and doors, 90 pushback, 92 engine start, 94 taxi out, 95 cabin secure, 96 tower clears take-off, 98 take-off, 104 climb, 110 cabin service at cruise, 114 anything odd at cruise.
Hangar (`dir:'C'`): 0 to 9 power up, checks, tow to the gate.

## A job
```js
AL.job({ id:'rampday', game:'ground', name:'Ramp agent', line:'One gate, one hour', pitch:'...', order:1, go:'Clock in',
  cast:{look:{...AL.TRAVELLERS[1], jacket:0xd7f03a}, pack:0},
  script:function*(H,ctx){ const k=H.k, fl=yield* AL.getFlight(k,{dir:'A',min:120,max:500,test:f=>f.gate<14}); ...; const r=yield* H.play('marshal',{arr:fl,fl:fl.dep,G:k.sim.gates[fl.gate],plane:fl.plane}); ...; H.finish({title:'...',text:'...',rows:[['Bags',40]]}); } });
```
or `make:k=>({...})` for a fully custom mode with the hooks used by the older games (`start,end,update,drive,camera,tap,drag,zoom,clock,bot,state,...`). `AL.host(k,def)` can be reused inside.
Groups: `trav, flight, ground, atc, team, eng, mgr, extra, story`. `options(k)`/`onOption(dataset,k)` add choices to the menu page.

## Host `H`
`H.play(id,ctx)`, `H.title(role,name,line,secs)`, `H.take(kind,G,tail)` (take over a real job: `h.ready`, `h.finish()`), `H.idle(until,text)` (watch, then fast-forward), `H.clear()`, `H.finish({...})`, `H.results`, `H.total()`, `H.clk=()=>[big,small,0..1,late]` for the clock box.
`AL.getFlight(k,opts)` waits for a suitable real flight. `AL.hurry(k,until,text)` fast-forwards. `AL.gatePt(g,x,y,z)` turns a point drawn for gate A3 into the same place at gate g.

## Widgets `mg`
All are generators returning 0..1 and all have autopilot: `hold`, `needle`, `dial`, `lever`, `choose` (returns {i,s,o}), `sort`, `swipe`, `trace`, `wires`, `inspect` (returns {s,missed,wrong}). `mg.widget(title,text,html)` + `mg.shut(e)` + `mg.setAuto(fn)` for your own panels, `mg.mark(score)`, `mg.flash(text)`, `mg.ray(x,y,objs)`, `mg.grab({objs:()=>[...],plane:y,onDrop})` to drag 3D objects. Use them for small steps, but give each job **its own signature 3D mechanic**; panels alone are not a game.

## Player `k`
`k.me` (position, `mode`: free, auto, still, sit, seat, rail, pose), `k.C` camera, `k.aim(title,line,[x,z,y,r,label])` goal, `k.prompt`, `k.say(who,text)`, `k.text(who,text,[replies])` phone message, `k.pins([...])`, `k.shot(...)` camera move, `k.reach`, `k.glide(x,z,yaw)`, `k.fade(fn)`, `k.scene`, `k.root` (detailed aircraft; `k.root.localToWorld(v)`), `k.cab` (seats, bins, doors), `k.tr` the figure, `k.card`. Outdoors set `me.lvl=3`, `me.y=0` and `me.where=(x,z)=>allowed` to walk on the ramp (positions are drawn-world coordinates).
Look at `AL.SET.above`: the from-above view with tap or hold to walk works for any job that uses the normal walking (`noAbove:1` turns it off).

## Rules for every game
- Own camera moves smoothly, works in portrait and landscape, thumb-sized buttons, nothing under the top corners (goal left, clock right).
- Text is short and plain. No jargon without a hint. Invented names only.
- Never teleport real people or vehicles in sight. Leave the simulation as the ground staff would have left it, also when the player quits (`end`).
- Vehicles you drive: use the real roads and stands; set `sim.yieldTo` so others give way.
- Reuse geometries, dispose what you create, no per-frame allocation.
- Test with the autopilot (`gm.js`, `storytest.js`) and look at pictures of every scene in both shapes.

## The main menu
`js/ap/menu.js` (pages) and `js/ap/guide.js` (all words, minutes, signs). Structure taken from the sister project, a train station: home (watch, play, once more, how it works, settings), then what one feels like doing (`moods`), then one page per game. Materials: a flight information screen for choosing, a boarding pass for reading about one game (three steps, choices, minutes, best stars, start button on the stub), an airline safety card in four pictures for "How it works", an overhead sign with the name. The living airport moves behind it; the camera flies to what one reads about.
- **A new game needs an entry in `moods` (its id), `steps` ([minutes, where, three times [sign, sentence]]) and `icons`.** A job's `options()` and `who` appear on its boarding pass by themselves.
- `AL.menu.show('home' | 'play' | 'watch' | 'mood:sky' | 'game:tug' | 'how:0')`. `G.title(1)` returns to the page of the last game, `G.launch(id)` starts one.
- Pictures: `node menu.js name "home|play|game:tug" 412 840`. Test with real taps, every game started and left: `node menutest.js 0 4` (part, number of parts).

## What exists
Older games: One Flight Home (`play.js`), The Floor, Burrow, Wrong Bag, On Time (`m_hub.js`), Open All Hours (`m_open.js`), Tower (`m_tower.js`), Tug Life (`m_tug.js`). New ones: add a line here when yours works.

| Job | Group | File | State |
|---|---|---|---|
| Cabin crew: gate to cruise (`crew`) | flight | m_crew.js | works, about 5 to 7 minutes |
| Red-eye arrival (`redeye`) | flight | m_crew.js | works |
| Purser (`purser`) | flight | m_crew.js | works, from above |
| Airport manager, campaign (`mgr_camp`) | mgr | m_mgr_data.js, m_mgr_core.js, m_mgr_ui.js, m_mgr.js | six chapters from three gates to thirty; saved in the browser |
| Airport manager, run it as it is (`mgr_free`) | mgr | same files | everything open, a loan, stars when you close the books |
| Story of a Flight | story | m_story.js | four types (turnaround, departure, cold and dark, arrival); picks up to twelve moments, plays gate work in whatever order it is ready, leaves out what cannot happen |
| Duty manager (`floor`) | team | m_floor.js | the spine: trouble plus nine kinds of desk calls; jump in and play the real role (host inside the mode) or send one of five crew with a strong side and a tired side |
| Check-in desk (`checkindesk`) | team | m_team_desk.js | papers with faults, seat map puzzle, scales, open case, tag; moment `checkin` 72 |
| Security lane (`securitylane`) | team | m_team_xray.js | X-ray belt with metal and soft filter, false alarms, hand scanner hot and cold; moment `security` 74 |
| Gate agent (`gateagent`) | team | m_team_gate.js | call groups, read passes, seats, standby list, hold the door; moments `gate` 76, `standby`, `laterun` 77 |
| Information desk (`helpdesk`) | team | m_team_walk.js, m_team_help.js | riddles from the live board and map; moments `infodesk`, `lostchild`, `claim` 55 |
| Coffee bar (`coffeebar`) | team | m_team_bar.js | hold to pour layers, steam milk, remember orders, stock; the real queue of a real cafe; moment `barista` 75 |
| Lost and found (`wrongbag`) | team | m_wrongbag.js | open the case, evidence costs time, then cameras, then a chase |
| Helping hands (`handson`) | team | m_team_walk.js, m_team_help.js | mop from above, wheelchair through the real crowd; moments `spill`, `escort` |
| Cleaning team (`cleancrew`) | team | m_team_clean.js | from above: mop the restroom and its door after every arrival, bring paper, close taps; four days; moment `cleanrush` |
| Police dog (`dogunit`) | team | m_team_dog.js | you are the dog: scent trails seen only near the nose, false trails, sit next to the right bag; three days; moment `sniff` |
| Open All Hours (`open`) | team | m_open.js | every shop from above |
| One Flight Home (`home`) | trav | play.js, m_trav.js, m_travh.js | the first story, now on a real flight from whatever A gate suits |
| The Long Evening (`tdelay`) | trav | m_travo.js | a real flight, really delayed three times; four people to help, one queue to sort; 4 endings |
| Two Tiers (`tcake`) | trav | m_travo.js | carry a birthday cake level through an airport; 5 endings |
| First Time (`tfirst`) | trav | m_travo.js | afraid of flying; every noise is a real phase of the flight; 5 endings |
| Last on the List (`tstandby`) | trav | m_travo.js | standby between real flights with real empty seats; 4 endings |
| Pip and the Window (`tchild`) | trav | m_travi.js | flying in with a small child; 4 endings |
| The Other Yellow Suitcase (`tcase`) | trav | m_travi.js | flying in, wrong bag, clues inside; 4 endings |
| Tight Connection (`tconnect`) | trav | m_travi.js | land at pier B, leave from pier C by air train; 4 endings |
| Turnaround boss (`boss`) | ground | m_ramp4.js | one real arrival and departure, twelve jobs, you or one of two helpers |
| Tug Life (`tug`) | ground | m_tug.js, m_ramp.js | six runs with real baggage trains, sometimes special cargo |
| The bag hall (`baghall`) | ground | m_baghall.js | three shifts on the real sorter, from above or riding along behind one suitcase |
| Fueller (`fueller`), Caterer (`caterer`), Water and toilets (`tanks`) | ground | m_ramp5.js | rounds with one truck: pick the order, drive from the depot, dock, do the job, refill |
| Pushback (`pushback`) | ground | m_ramp5.js | four departures at A, B and C, the tail goes left or right, neighbours close by |
| On Time (`hub`) | ground | m_hub.js | the older game: six gates from above |
| First landing (`firstland`) | flight | m_pilot2.js | short final to runway exit |
| Captain: arrival to gate (`caparr`) | flight | m_pilot2.js | descent, landing, taxi, marshaller |
| Captain: full departure (`capdep`) | flight | m_pilot3.js | cold cockpit, clearance, engine start, taxi, take-off, climb |
| Captain: trouble aloft (`aloft`) | flight | m_pilot2.js | storm detour, then the sick passenger |
| Controller (`atccareer`) | atc | m_atc.js, m_atc2.js | ladder Delivery, Ground, Tower, Approach, everything; one star opens the next desk |
| Free shift (`atcfree`) | atc | same files | any mixture of the four desks, three levels |
| Quick shift (`tower`) | atc | m_tower.js | the older game: runway control only |
| Line engineer (`lineeng`) | eng | m_eng.js | three real aircraft, nine faults with four causes each |
| Night hangar: cold and dark (`coldday`) | eng | m_eng2.js, m_eng.js | covers, power, last check, tow to a real gate |
| The check ride (`ladder`) | flight | m_pilot2.js | five landings: breeze, crosswind, puffins, night, van on the runway |

### Tower: how it is built
- `AL.ATC(k,{pos,level,filter,events,err,free})` in `m_atc.js` is one controller desk: strips, scope, window view, commands, readbacks, events, conflicts, autopilot. The jobs and the moments atc_app 20, atc_gnd 28, atc_clr 78 and atc_go 96 are in `m_atc2.js`. With `odd:1` delivery feeds itself (`supply`: crews call early, one to five strips at a time), gives slot times and hands out `oddity` requests (wrong gate on the strip, a wished level, a silly code, a similar callsign answering); with `push:1` the same desk approves pushbacks. `state.idle` is the longest gap without work in seconds: keep it at 10 or less.
- `ask(kind,plane,flight)` is a request on a strip; `grant` is the answer. The simulation asks through `sim.ctl` and `sim.atc` and waits until the request is marked `ok`. `talk(plane, words, readback, then, wrong)` says it, hears it back and sometimes gets it wrong.
- `AL.atcApp` steers arrivals that come from outside (`sim.vector`). `wise(a)` is the automatic approach controller; it takes over again when the player leaves.
- `stop()` gives everything back. Rank is kept in `pb_atc_rank` in localStorage.

### Maintenance: how it is built
- A fault is data in `FAULTS` (`m_eng.js`): causes, how to repair each, whether the rule book lets it fly, and tests. A test gives each cause a key; causes with another key than the real one are ruled out. `OLD` holds marks that look like a cause and are not; about every second time one is shown where there is otherwise nothing, and the note says only what is seen. In `speed` and `shake` every reading fits two causes, so two tests must be combined; prefer that for new faults. To add a fault: add an entry, a place in `PL` if needed, and a model in `mdl` with its `SPOT`.
- `E.case(ctx,{id,cause})` plays one from report to signature. Repairs are in `E.fixes`, made of `slide`, `turn`, `rub`, `pluck`, `pump`. `AL.engOrder=['tyre','bang','hyd']` fixes the order for tests.
- `AL.coldFlight(k,H)` (`m_eng2.js`) reserves a gate (`G.tow`), wakes the aircraft outside the hangar and hands back `{fl,G,plane,pl,cold}`. `cold.tug()` starts the tug, the bar and the aircraft, which are stepped inside the simulation. Leaving before the tow puts everything back; leaving during it lets the tug finish alone. Moments eng_covers 0, eng_power 2, eng_check 4, eng_tow 6, eng_call 66.
- Pictures with set-up code: `node play.js GAME 10,20 "js before start" name [portrait] [seconds to skip] ["js at each picture"]`.

### Cabin crew: how it is built
- Scenes in `m_cabin.js` (cab_greet 80, cab_bins 82, cab_doors 87), `m_cabin2.js` (cab_demo 94.5, cab_secure 95, cab_land 15, cab_bye 45), `m_cabin3.js` (cab_trolley 110, cab_bumps 112, cab_talk 113, cab_puffin 114, cab_bell 13, cab_purser), `m_cabin4.js` (cab_seats 82.5: two real rows seen from above, tap two people to swap until every wish holds, always solvable; cab_medic 114.2 and cab_medic2 12: six cases with questions, objects, pulse, medical case, a doctor among the passengers and the captain's decision, `ctx.ill` forces a case). Jobs in `m_crew.js`.
- The aircraft waits at the runway for the cabin check: `flight.holdFor={line:1}` until it is done. Cruise scenes need `plane.stay=1`; every job clears it in its `finally`.
- Test one scene: `node moment.js "cab_trolley" "4,12" name [portrait]`, then `python3 sheet.py name`.

### Traveller journeys: how they are built
- `AL.TR.journey({id,name,line,pitch,order,ends:{key:[title,text,stars,picture]},keep,script:function*(J){...return 'key'}})` in `m_trav.js` registers the job, the menu stamps and the end card. Endings found are kept in `localStorage.pf_passport`; the menu page has a Passport button.
- `J` is the stage. `J.k` is the usual kit, `J.T` (`kit.trav`) the real passenger: `J.T.p` person, `J.T.fl` flight. A journey is always played by a person the simulation knows, with a real seat.
- Legs: `J.depart({t,at:'kerb'|'hall'|'gate',seat,city,fl})`, `J.kioskNow()`, `J.security()`, `J.toGate()`, `J.settle({item,coat})` (queue, scan, bridge, aisle, locker, seat, belt; false when the gate has shut), `J.fly(text,{on:phase=>{}})`, `J.arrive({seat,free,isl})`, `J.land()`, `J.leave()`, `J.down()`, `J.claim()`, `J.exitTo()`. `J.delay(seconds)` really moves the departure.
- People: `J.actor(name or look,{s,cab})` has bones, `at`, `go`, `follow`, `pose`, `hold`; `J.seatAct` puts them in a real gate seat; `J.meet(actor,[[1,'they say'],[0,'you say'],{ask:[...]}])` is a filmed conversation and returns the choice; `J.ask` does it by phone; `J.choice` is a card.
- By hand (`AL.TR.hands`, `m_travh.js`): `bin`, `unbin`, `belt`, `blind`, `tray`, `aisle`, `drink`, `lap`, `breathe`, `carousel`, `hug`, `search`. While one runs, `J.st` owns the camera and the finger: `J.on({cam,down,move,up,update,pose,hands,bot})`. `J.carry(mesh,{lim,rate})` is anything that must stay level while walking.
- Hooks others may use: `G.mode.phone`, `G.mode.canSkip`, `G.mode.hide(i)` and `G.mode.hideNear` (hide people close to the camera) in `play.js`; `me.cs` (figure size in the cabin); `cab.binBag(locker, bag, on)`; the claim hall and piers B and C have their own walking maps in `k.MAP` (`f0`, `isl`).
- Moments tr_seat 80, tr_belt 55, tr_cup 114 (`m_travm.js`) use the same pieces for a real passenger of the story's flight.
- Tools: `node jr.js tcake,tcase 900` plays journeys on autopilot and prints every step (`tcake:0` always takes the first answer, `:1` the second, `:c` is a careless player; `PICK='regex'` steers the choices); `node jrshot.js tcake name [portrait]` takes a picture at every change, then `python3 sheet.py name` makes one sheet; `node hands.js bin 0.5,2,4 name [portrait] '{"bot":0}'` pictures one hands-on scene.

### Airport manager: how it is built
- `m_mgr_data.js` (`AL.MD`): all words and numbers: airlines and their bosses, departments, modules, upgrades, policies, events, chapters. Change balance here first.
- `m_mgr_core.js` (`AL.MGR`): `fresh(mode)` makes the saved game `M` (plain data), `core(M, world, callbacks)` holds every rule, `world(sim)` drives the real simulation (`start`, `apply` once a second, `skip`, `stop`). No page needed, so `tools/mgr.js` runs it in Node.
- `m_mgr_ui.js`: the screens as HTML strings, the gate plan with dragging, charts, cards. Buttons carry `data-a="action:value"` and all go through `act`.
- `m_mgr.js`: map, pins, overlays, shade over closed parts, first lesson, saving (`pb_mgr_camp`, `pb_mgr_free` in localStorage), autopilot.
- The plan `M.plan` repeats every day: `{id, al, g, t, no, city, turn}`; `g` = -1 means no gate yet. `M.abs` counts minutes; one minute is five seconds of simulation.
- A working day is the morning only: doors open 06:00 (`OPEN`), the books close when the last planned flight has gone, 13:08 (`LAST`) at the latest. About four real minutes at 8x. Then `M.shut=1`: time stands still, the player reads the statement, plans, and `C.morning()` plus `W.start(C)` begin the next day with a fresh airport (behind a fade).
- Decisions: `D.CALL` are small two-button calls on the map that never stop time (one about every 20 to 40 seconds at 8x; they wait while a screen is open; unanswered means the second button). `D.EV` are the bigger questions, one or two a day. `W.look()` tells the calls what is really going on.
- `C.stuck()` says in plain words what stands between the player and the next chapter, often with a one-tap way out (adviser chip and office). `C.why()` compares yesterday with the day before: money, popularity parts (`C.popParts`), causes of late flights and missed flights. The page is `why` in the UI.
- One runway manages about 8 landings and take-offs an hour, two about 19 (`CAPS`, measured in the real simulation). Flights added at short notice fly from tomorrow (`W.tooSoon`).
- Balance target: a sensible player finishes the campaign around day 26 to 30, an idle one stands still, a greedy one stalls, is told why and can recover.

### Ground crew: how it is built
- `AL.RAMP(k)` (`m_ramp.js`) is the shared kit. `R.rig(vehicle)` drives any real vehicle, with carts and suitcases; `R.wheel(moment, ()=>rig)` adds stick, camera and view button. Every moment calls `R.wipe()` in `end`.
- Driving: stick up is speed, sideways is steering. The rig brakes by itself for corners, vehicles, people and aircraft, and helps along the guide line or the lane while the thumb is near the middle. People standing in the way step aside. Two vehicles nose to nose: `sim.yieldTo.wait` lets the other one go first.
- Stuck: the rig backs out by itself, then `Q.stuck` shows the button "Get me out" (`Q.rescue()`); moving about for 12 s without getting anywhere counts too. Test driving with `tools/thumb.js` (a clumsy thumb through real touches, prints lane error, stops, clips and a trace of drives that never arrive).
- `m_ramp5.js`: `ROUND` is the engine behind Fueller, Caterer, Water and toilets and Pushback: orders of real flights, choice from above, drive, moment, refill at the depot.
- `R.take(ctx,H,kind)` claims a job of the turnaround (`R.JOB[kind]` in `m_ramp2.js` is what the vehicle does); `h.ready`, then `h.finish()`. `R.leg(ctx,H,'inF')` takes a stretch of road with a loaded train.
- `R.place` (drag real things to where they belong), `R.valve` (hold in the green), `R.cord` (hose or cable), `R.spray`, `R.see` (scene from a fixed camera).
- Moments: marshal 35, chocks 38, bridge 40, unload 50, haul 55, service 58, fuel 60, cater 62, sorter 68, load 70, latebags 84, doors 86, push 90. `AL.RAMP_DRIVE(k,mg,H,{get})` makes a moment out of any drive, `AL.BAGHALL(k,mg,H,options)` out of any minute in the bag hall.
- The marshaller and the pushback driver move the aircraft themselves through `plane.pilot.taxi` and `plane.pilot.push`, and always hand it back on the exact line.
- Test: `node mom.js "marshal,chocks,bridge,unload,haul" 260`, `node mom.js "fuel,cater,service,sorter,load,latebags,doors,push" 420`, with pictures `node mom.js fuel 40 5,15,30 portrait`.

### Pilot game: how it is built
- `AL.flyer(sim,plane)` (`m_pilot.js`) is the flight model. It installs `plane.pilot` hooks and is the only thing that moves the aircraft while it is held. `f.take(ctl)` gives it to a player, `f.drop()` gives it back; with no controls attached it finishes the phase by itself.
- `AL.flyCtl(k,f,options)` is everything the player sees: stick, buttons, lever, rings, taxi arrows, docking display, cockpit and outside camera.
- `AL.CK` (`cockpit.js`) is the cockpit as a machine: batteries, external power, APU, inertial reference, pumps, engine masters. `AL.CK.pressed(name,state)` hears every switch. Names are the printed labels (`BAT 1`, `EXT PWR`, `sw BEACON`, `IR knob 1`, `master 1`).
- `AL.pilotKit` (`m_pilot2.js`) has `board`, `wrap` and `planeOf` for new flying moments.
- Extra hooks in `sim.js`: the landing hook may set `plane.ga=1` for a go-around, `plane.pilot.after(dt,plane)` runs after the hero aircraft is drawn, `sim.ig.ahead` tells whether taxi traffic is in the way.
- Moments: p_descent 10, p_land 22, p_taxin 30, p_setup 78, p_start 92, p_taxout 94, p_takeoff 98, p_climb 104, p_weather and p_medic 114.
- Tools: `node pil.js JOB 1 400` (autopilot, no pictures; skill -1 is a player who touches nothing), `node pilshot.js JOB name 0 "20" ":go(s=>s.ph==='flare')"` (pictures at chosen points), `node pilquit.js JOB "s=>s.ph==='app'"` (leave half way and see that the aircraft carries on), `STUCK=900 node pilthumb.js firstland skilled,calm,clumsy,wild,confused 200 2` (people with thumbs through real touch events: they see late, over-correct, let go). Every one of them must land on the first try; scores should fall from skilled to wild.
- Flying aids: the automatics help more the further off the path you are and close to the ground. Holding the bird on the diamond turns it gold. The landing mark is the touchdown (softness, centreline, zone) times how steady the flying was (`f.steady()`: distance from the diamond, busy hands, time in the green); three stars need all of them, and `gradeLanding().tip` says what to do better. Thumb profiles score about: wild 40, clumsy 57, calm 80, skilled 87. In the flare the green zone slides down with height: left alone about 300 ft a minute, following the green about 130.

## Airport team: days, grades and explained mistakes

`TM.shifts(id, days)` in `m_team.js` gives a job a week of days. Used by `checkindesk`, `securitylane`, `gateagent`, `coffeebar`, `cleancrew`, `dogunit`.

- `days`: `[{n:'title', t:'short line for the menu', rules:['what is new', ...], ...}]`. Everything else in a day is handed to the moments as `ctx.rule` (faults, banned or allowed things, menu, crowd).
- In the job: `options:WEEK.options, onOption:WEEK.onOption`, start the script with `const d=yield* WEEK.brief(H,'Role')`, end it with `WEEK.finish(H,{...})` in place of `H.finish`.
- Saved in the browser as `pt_<job>`: `{top, best:[0..1 per day]}`. A C (60%) opens the next day.
- `S.teach(key, title, text)` on a stage stops the game and explains a rule the first time that mistake happens (once per visit). While `S.held` is set a game must stop its own clocks. It returns false when the rule was explained before: use a short `mg.flash` then.
- `cur.peek` on a moment is for tests: it shows what is on the desk so that a script can touch the right place, or the wrong one.

People between the camera and the player are hidden in every third-person job (`camHide` in `play.js`), also when a moment brings its own camera, as long as `me.mode` is `free`.
