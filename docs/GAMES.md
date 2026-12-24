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

## What exists
Older games: One Flight Home (`play.js`), The Floor, Burrow, Wrong Bag, On Time (`m_hub.js`), Open All Hours (`m_open.js`), Tower (`m_tower.js`), Tug Life (`m_tug.js`). New ones: add a line here when yours works.

| Job | Group | File | State |
|---|---|---|---|
| Cabin crew: gate to cruise (`crew`) | flight | m_crew.js | works, about 5 to 7 minutes |
| Red-eye arrival (`redeye`) | flight | m_crew.js | works |
| Purser (`purser`) | flight | m_crew.js | works, from above |
| Airport manager, campaign (`mgr_camp`) | mgr | m_mgr_data.js, m_mgr_core.js, m_mgr_ui.js, m_mgr.js | six chapters from three gates to thirty; saved in the browser |
| Airport manager, run it as it is (`mgr_free`) | mgr | same files | everything open, a loan, stars when you close the books |
| Story of a Flight | story | m_story.js | works, waits for more moments |
| One Flight Home (`home`) | trav | play.js, m_trav.js, m_travh.js | the first story, now on a real flight from whatever A gate suits |
| The Long Evening (`tdelay`) | trav | m_travo.js | a real flight, really delayed three times; four people to help, one queue to sort; 4 endings |
| Two Tiers (`tcake`) | trav | m_travo.js | carry a birthday cake level through an airport; 5 endings |
| First Time (`tfirst`) | trav | m_travo.js | afraid of flying; every noise is a real phase of the flight; 5 endings |
| Last on the List (`tstandby`) | trav | m_travo.js | standby between real flights with real empty seats; 4 endings |
| Pip and the Window (`tchild`) | trav | m_travi.js | flying in with a small child; 4 endings |
| The Other Yellow Suitcase (`tcase`) | trav | m_travi.js | flying in, wrong bag, clues inside; 4 endings |
| Tight Connection (`tconnect`) | trav | m_travi.js | land at pier B, leave from pier C by air train; 4 endings |
| First landing (`firstland`) | flight | m_pilot2.js | short final to runway exit |
| Captain: arrival to gate (`caparr`) | flight | m_pilot2.js | descent, landing, taxi, marshaller |
| Captain: full departure (`capdep`) | flight | m_pilot3.js | cold cockpit, clearance, engine start, taxi, take-off, climb |
| Captain: trouble aloft (`aloft`) | flight | m_pilot2.js | storm detour, then the sick passenger |
| The check ride (`ladder`) | flight | m_pilot2.js | five landings: breeze, crosswind, puffins, night, van on the runway |

### Cabin crew: how it is built
- Scenes in `m_cabin.js` (cab_greet 80, cab_bins 82, cab_doors 87), `m_cabin2.js` (cab_demo 94.5, cab_secure 95, cab_land 15, cab_bye 45), `m_cabin3.js` (cab_trolley 110, cab_bumps 112, cab_talk 113, cab_puffin 114, cab_bell 13, cab_purser). Jobs in `m_crew.js`.
- The aircraft waits at the runway for the cabin check: `flight.holdFor={line:1}` until it is done. Cruise scenes need `plane.stay=1`; every job clears it in its `finally`.
- Test one scene: `node moment.js "cab_trolley" "4,12" name [portrait]`, then `python3 sheet.py name`.

### Traveller journeys: how they are built
- `AL.TR.journey({id,name,line,pitch,order,ends:{key:[title,text,stars,picture]},keep,script:function*(J){...return 'key'}})` in `m_trav.js` registers the job, the menu stamps and the end card. Endings found are kept in `localStorage.pf_passport`; the menu page has a Passport button.
- `J` is the stage. `J.k` is the usual kit, `J.T` (`kit.trav`) the real passenger: `J.T.p` person, `J.T.fl` flight. A journey is always played by a person the simulation knows, with a real seat.
- Legs: `J.depart({t,at:'kerb'|'hall'|'gate',seat,city,fl})`, `J.kioskNow()`, `J.security()`, `J.toGate()`, `J.settle({item,coat})` (queue, scan, bridge, aisle, locker, seat, belt; false when the gate has shut), `J.fly(text,{on:phase=>{}})`, `J.arrive({seat,free,isl})`, `J.land()`, `J.leave()`, `J.down()`, `J.claim()`, `J.exitTo()`. `J.delay(seconds)` really moves the departure.
- People: `J.actor(name or look,{s,cab})` has bones, `at`, `go`, `follow`, `pose`, `hold`; `J.seatAct` puts them in a real gate seat; `J.meet(actor,[[1,'they say'],[0,'you say'],{ask:[...]}])` is a filmed conversation and returns the choice; `J.ask` does it by phone; `J.choice` is a card.
- By hand (`AL.TR.hands`, `m_travh.js`): `bin`, `unbin`, `belt`, `blind`, `tray`, `aisle`, `drink`, `lap`, `breathe`, `carousel`, `hug`, `search`. While one runs, `J.st` owns the camera and the finger: `J.on({cam,down,move,up,update,pose,hands,bot})`. `J.carry(mesh,{lim,rate})` is anything that must stay level while walking.
- Moments tr_seat 80, tr_belt 55, tr_cup 114 (`m_travm.js`) use the same pieces for a real passenger of the story's flight.
- Tools: `node jr.js tcake,tcase 900` plays journeys on autopilot and prints every step; `node hands.js bin 0.5,2,4 name [portrait] '{"bot":0}'` pictures one hands-on scene.

### Airport manager: how it is built
- `m_mgr_data.js` (`AL.MD`): all words and numbers: airlines and their bosses, departments, modules, upgrades, policies, events, chapters. Change balance here first.
- `m_mgr_core.js` (`AL.MGR`): `fresh(mode)` makes the saved game `M` (plain data), `core(M, world, callbacks)` holds every rule, `world(sim)` drives the real simulation (`start`, `apply` once a second, `skip`, `stop`). No page needed, so `tools/mgr.js` runs it in Node.
- `m_mgr_ui.js`: the screens as HTML strings, the gate plan with dragging, charts, cards. Buttons carry `data-a="action:value"` and all go through `act`.
- `m_mgr.js`: map, pins, overlays, shade over closed parts, first lesson, saving (`pb_mgr_camp`, `pb_mgr_free` in localStorage), autopilot.
- The plan `M.plan` repeats every day: `{id, al, g, t, no, city, turn}`; `g` = -1 means no gate yet. `M.abs` counts minutes; one minute is five seconds of simulation.

### Pilot game: how it is built
- `AL.flyer(sim,plane)` (`m_pilot.js`) is the flight model. It installs `plane.pilot` hooks and is the only thing that moves the aircraft while it is held. `f.take(ctl)` gives it to a player, `f.drop()` gives it back; with no controls attached it finishes the phase by itself.
- `AL.flyCtl(k,f,options)` is everything the player sees: stick, buttons, lever, rings, taxi arrows, docking display, cockpit and outside camera.
- `AL.CK` (`cockpit.js`) is the cockpit as a machine: batteries, external power, APU, inertial reference, pumps, engine masters. `AL.CK.pressed(name,state)` hears every switch. Names are the printed labels (`BAT 1`, `EXT PWR`, `sw BEACON`, `IR knob 1`, `master 1`).
- `AL.pilotKit` (`m_pilot2.js`) has `board`, `wrap` and `planeOf` for new flying moments.
- Extra hooks in `sim.js`: the landing hook may set `plane.ga=1` for a go-around, `plane.pilot.after(dt,plane)` runs after the hero aircraft is drawn, `sim.ig.ahead` tells whether taxi traffic is in the way.
- Moments: p_descent 10, p_land 22, p_taxin 30, p_setup 78, p_start 92, p_taxout 94, p_takeoff 98, p_climb 104, p_weather and p_medic 114.
- Tools: `node pil.js JOB 1 400` (autopilot, no pictures; skill -1 is a player who touches nothing), `node pilshot.js JOB name 0 "20" ":go(s=>s.ph==='flare')"` (pictures at chosen points), `node pilquit.js JOB "s=>s.ph==='app'"` (leave half way and see that the aircraft carries on).
