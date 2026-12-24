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
Older games: One Flight Home (`play.js`), The Floor, Burrow, Wrong Bag, On Time (`m_hub.js`), Open All Hours (`m_open.js`), Tower (`m_tower.js`), Tug Life (`m_tug.js`), Cabin Crew (`m_crew.js`). New ones: add a line here when yours works.

| Job | Group | File | State |
|---|---|---|---|
| Story of a Flight | story | m_story.js | works, waits for more moments |
