# Architecture

Plain scripts, one global `AL`, `THREE` r160 from a CDN. Each file wraps its contents in a block `{ ... }`, so names stay private. Load order is in `index.html`.

## Units and coordinates
- Metres, Y up, +X east, +Z south (airside), -Z landside. `H = 198` is the centre line of the main terminal.
- Floors: 0 = baggage and arrivals, `F1` = 4.35 departures and gates, `F2` = 9.7 air train station.
- **Simulation position is not always drawn position.** Concourses B and C live in their own frame at x > 1500 (`L.world(x,z,out)` converts to the drawn world, `L.gx(g)` = a gate's x in the simulation), and the landside is drawn 72 m further north (`L.D`, `L.landZ`). Always convert before placing a camera or a prop.
- `P.lvl` (where a person is): 0 ground floor, 1 departures inside, 2 indoor tram, 3 outdoors at ground level, 4 kerb and bridge, 5 air train or jet bridge, 6 inside the detailed aircraft (coordinates local to the aircraft: x across, z -17 nose to 13 tail, floor 3.44), 7 not shown, 8 riding a train, 9 hidden.

## Simulation (no graphics, runs in Node)
`layout.js` (all coordinates) -> `jetpath.js` -> `simcore.js` (engine: people, bags, vehicles, trains, radio) -> `simpeople.js` (what passengers do) -> `simland.js`, `simvillage.js`, `simedges.js` -> `sim.js` (aircraft, gates, turnarounds, baggage, schedule).
- Fixed step 0.1 s. `sim.t` = seconds of motion, `sim.clock` = minutes of the day; one second of motion is 0.2 clock minutes. Renderers interpolate with `sim.alpha`.
- Everybody is a generator: `yield 3` waits 3 s, `yield () => test` waits for a condition, `yield* walk(...)`, `yield* drive(...)`. Start a loose job with `sim.X.run(gen)`.
- 30 gates share a 960 s cycle, so a flight leaves about every 32 s. A turnaround takes about 470 s.
- `turn(G, arr, dep, plane, first)` in `sim.js` is the whole turnaround, in order. `G` is the gate, `arr` and `dep` are flights, `G.crew` are ramp workers.

## Hooks for games (in `sim.js`)
- `sim.focus(plane)`: there is ONE detailed aircraft model. This dresses any aircraft of the simulation in it and seats the people really on board. `sim.hero.plane` is the aircraft currently dressed. Set `plane.keepFocus = 1` to stop anything else taking it away.
- `sim.findFlight({dir:'D'|'A', min, max, test})`: real flights to work on, soonest first. Seconds until departure (or until parked).
- `sim.claim(kind, G, function*(G){...})`: your generator does the next job of that kind at that gate instead of the ground staff. The turnaround waits for it. It must leave the same end state (door shut, vehicle gone, counters updated).
- `plane.pilot = {descent, land, rollout, taxi, start, takeoff, cruise}`: each a generator that flies the real aircraft during that phase.
- `arrival.long = 1` (set more than 310 s before it is due) makes it start high and far out. `plane.stay = 1` keeps a departure going into cruise until cleared.
- `flight.greet = function*(person, flight){...}`: whoever steps through the front door of the detailed aircraft runs through this, one at a time (others wait on the bridge). Return 'in' (already inside), 'no' (sent back to the terminal) or nothing. `arrival.gap`: seconds between people leaving (0.72).
- `flight.hold = 1` keeps a flight at the gate. `sim.ctl(kind, plane)` lets a controller refuse 'cross', 'line', 'go', 'push'.
- Air traffic control: `sim.ctl(kind,plane,flight)` also gets the flight. `sim.atc(kind,plane,flight)` is the same for 'taxi', 'taxiin' and 'land' ('land' false = go around). `sim.man={del,gnd,twr,app}` silences the automatic radio on those frequencies; with `del` a flight waits for `flight.clr=1` before pushing. `plane.halt=1` stops a taxiing aircraft, `plane.route=[[x,0,z]..]` is another way to the runway or the gate, `plane.way` is the path it is on, `plane.ga=1` breaks off a landing.
- `flight.holdFor={clr,push,taxi,taxiin,cross,line,go,land:1}` with `flight.mine=1` makes one flight wait at that step. Clear it again in `end`.
- `sim.vector=function*(plane,flight)` flies arrivals until they are on final (x -3300); it needs `.room()` and `.busy(plane)`.
- `G.tow=1` keeps the next arrival of a gate away; put an aircraft into `G.towed` once it stands there and the turnaround starts with it (`arrival.npax=0` for an empty one). `sim.tow={g,p}` holds arrivals for gates up to g while a tug is on taxiway Bravo.
- `sim.yieldTo`: a position that vehicles give way to. With `.list=[{x,z}..]` all of them count and taxiing aircraft stop short of them too; `.v` and `.still` say how the driver moves, `.wait` is a vehicle that may go first. Vehicles stop short, and after about two seconds they swing round whoever just stands there (`passBy`, `sidestep` in simcore.js). Nobody drives through anybody.
- Vehicles with `v.hand=1` are not moved by the simulation: somebody drives them (`R.rig` in `m_ramp.js`).
- Claims: chocks, gpu, bridge, bridgeoff, fuel, cater, cater2, water, lav, unload, loaderF, loaderA. The claiming generator is called with `(G, def)`; `yield* def()` does the usual thing.
- `G.leg={inF,inA,outF,outA}`: `function*(train,G,def,to)` drives one stretch between aircraft, belts and bag hall. For gates of B and C also `downF/downA` (bag hall to the tunnel) and `upF/upA` (aircraft to the tunnel); `in` and `out` then begin at the tunnel. `R.rig` thinks in the picture of concourse A and turns it into the world with its frame `F`. `G.sorter=function*(bag,train)` holds each arriving suitcase at the foot of the belt and may set `bag.toCart`. `G.bagGate={hold,next,bag}` lets suitcases into the hold one at a time.
- `plane.pilot.push=function*(plane,{tug,X,Z,L1,Lp,R})` does the pushback. It must end at the usual place. `AL.jetHand={i,cab:[x,y,z]}` moves a jet bridge by hand.
- `sim.hall={scan(bag,flight,side),read(bag,flight),stop}`: somebody runs the bag hall. `scan` may return a generator (screening), `read` returns true for a tag nobody can read (the case goes round until `bag.sent` is a gate; a wrong gate really is a wrong chute), `stop` halts the sorter, `bag.fast` is express.

### Running the whole airport (used by the manager, `m_mgr_core.js` `world`)
All neutral by default; `W.stop()` puts everything back.
- `sim.wipe()` takes every traveller, flight and moving aircraft away; `sim.startAll()` starts the normal airport again.
- `sim.pace = {desk, sec, ramp, clean}`: how long work takes (1 = normal). `sim.hold = {in, out}`: stop landings or departures.
- `sim.off = {rail, tram, air0, air1, link}`: these trains stay at a stop once empty. `lane.open`, `desk.shut`, `unit.shut` close single places. `sim.rw.one = 1`: one runway for everything.
- `sim.nextPair(G)` replaces the automatic next flight at a gate; `sim.ig.mkPair(gate, tDep, first, {al,no,from,to,n,na})` makes a chosen one.
- `sim.meter(kind, value, person)` reports what people really go through: sec, desk, bag, lost, board, missed, wc. `unit.sold(p, price)` reports a sale. `sim.modeOf`, `sim.wayOf` change how people travel. `sim.beltStop` stops the bag loop.

### The cabin (`cabin.js`, `m_cabin*.js`)
- 23 rows of 6, `AL.L.cab`: `rows`, `pitch` .92, `row1` 7.3. Ask `sim.seatPos(row,col)`, `AL.rowS(row)`, `AL.eyeAt`; never write the numbers down again. Windows are in step with the rows. People at `lvl` 6 are drawn a little slimmer.
- `AL.LIVERIES` (`m_planes.js`) paints both the simple and the detailed aircraft. `ex.setLivery(id)` repaints skin, tail and engines one piece per frame, `cab.setLivery` the inside. `heroSync` in `app.js` calls both when the focus moves.
- Parts that games may move: `cab.setTray(row,col,v)`, `cab.seats[i].recT`, `cab.bins[i].t`, `cab.binBags(i,on)`, `cab.carts[i].t`, `cab.jumps[i].t`, `cab.open(on)` (hides everything at locker height, for a view from above with `G.near` cutting the ceiling).
- Repeated parts use `rowInst` (cabin.js): two densities, chosen per block of three seats in `cab.lodStep`; blocks out of view are not sent. Master matrices are in `userData.lod.all`; after changing them directly call `userData.lod.touch()`.
- A new livery is painted off screen and sent to the graphics card in strips, one per frame (`strips` in exterior.js).
- `js/ap/budget.js` leaves out what cannot be seen, by clearing `layers.mask` and `castShadow` (never `visible`): trees and parked cars in squares with a plain far shape, terminal interior seen from a cabin, shadows under a closed roof. A new static InstancedMesh named `cars ...` is picked up by itself. `K.simple` (m_kit.js) makes the far shape of vehicles and trains.
- `AL.cabinPA` (`m_cabin_pa.js`) shows the announcement caption inside any aircraft from its real state. `AL.cabinSay(who,text,secs)` adds one; `AL.noPA=1` keeps it quiet.
- `AL.CAB.stage(k,ctx)`: camera, speech bubbles, buttons, taps and dragging in aircraft coordinates. Start a new cabin scene from this. `ctx.aboard=1` leaves the player in the cabin between scenes.

## Drawing
`core.js` (geometry and material helpers), `skin.js`, `exterior.js`, `cabin.js`, `cockpit.js`, `cutaway.js` = the detailed aircraft. `airport.js`, `shops*.js`, `islands.js`, `terminal.js`, `w_*.js` = buildings. `people.js`, `m_vehicles.js`, `m_planes.js`, `m_trains.js`, `movers.js` = everything that moves, instanced. `app.js` = airport views, tapping, cards, boards, radio, link between simulation and detailed aircraft (`heroSync`). `main.js` = start-up, sky, cameras, input, frame loop.

## Games
`play.js` holds the player character, controls, camera, phone, story engine and menu. One Flight Home and the journeys (`m_trav*.js`) put the player in the place of a real passenger of a real flight (`kit.trav.adopt`), so queues, doors and the clock are the simulation's own. `m_*.js` are games registered in `AL.MODES`. See `GAMES.md`.

## Budget
Wide view about 2.7 to 2.9 million triangles and 550 draw calls. Do not add much to it. Merge static geometry, instance anything repeated, allocate nothing per frame.

## Baggage claim (ground floor of the head house)
- Built by `js/ap/w_claim.js` (`AL.buildClaim`, called by `terminal.js` after the halls). Positions in `L.clm` (`layout.js`): main aisle, lanes beside the carousels, gaps for the gardens, seats in front (`pod`), customs wall.
- How people walk there (`low`, `leave`, `podSit` in `simpeople.js`): escalator, main aisle, a lane, north aisle, a portal in the customs wall (`L.lowLanes`). Keep those free. Everything else is walked round; the player's collision comes from the shapes.
- Ceiling: `G.ceil`, visible only while the camera is below 3.9 and inside the building (floor `onBeforeRender` in `terminal.js`). From above one looks in. The buttons Departures and Ground floor also bring the point the camera looks at to that floor (`U.ty` in `app.js`), so that zooming in ends up inside.
- Service rooms have no lid of their own, the ceiling closes them. Flat things on the floor need y .014 or more, or the lawn outside shines through at low angles.
- Check: `node claim.js 500` (who is stuck, who stands inside something solid).

## Arrivals hall and kerbs
- Arrivals hall north of the customs wall: `js/ap/w_arr.js` (`AL.buildArr`), positions and free ways in `L.arr`: south aisle, corridors in front of the doors, the way to the escalators, north aisle. People: `hallTo`, `toSpot`, `low` in `simpeople.js`.
- Kerbs: positions in `L.curb`, drawn by `js/ap/w_curb.js` (wraps the `W.land` hooks after `w_link.js`), simulated by `js/ap/simcurb.js` (`sim.shut` shuttle lines, `sim.stalls` app-ride stalls, `sim.book(p)`, `sim.shutWait`).
  Upstairs: inner drop-off road, planted median, outer drop-off road (`slotAt` in `sim.js`, slots 16 and up). Ground: taxis and friends, shuttle island (8 lines), main road, pickup centre with rows A to E in place of the two front rows of the car park.
- Crossings: `L.zebras`. Vehicles give way when somebody is on one, for at most 9 seconds. The two at the glass bridge follow `sim.walkSig`.
- Check: `node curb.js 600` (rides, shuttles, queues, vehicles that stand still), `node claim.js 500` (people on the ground floor; those counted near x +-46 are on the escalators).
- Car park: `AL.L.LAND.bays` holds every bay, on the ground and on the two upper decks (`L.deckP`), with the ways in and out for cars and people. `sim.js` uses only that list (`parkCar`, `leaveBay`, `toBay`). Two lanes out: `carPath.parkOut` for parked cars, `rideOut` for app rides. Traffic check: `node road.js 300`.
- Flicker: never put two floors at the same height. Leave the upper one's area out of the lower one, or keep 6 mm between them (and .016 above the ground-floor slab). `node flicker.js name "A.setView('a_ride')"` freezes the airport, nudges the camera and paints every jumping pixel red: solid red patches are faults, thin edges and people are normal.

## Car rental centre, koi ponds, camera
- Car rental: `L.rental` (`layout.js`), simulation `simrent.js`, drawing `w_rent.js`. 750 m down the road at x 886 to 1037. Six shuttles go round between stop 4 of the shuttle island and the centre and come back on a busway behind the car parks (z -258.5, then x 50). People ride in them (level 7 = not drawn, but they keep their place, so they can be followed). `sim.pickup(p,'hire')` for arrivals, `sim.giveBack` for departures. The yard is a list of real cars. Check: `node rent.js 800`.
- The roof of the centre is in `W.layerOutRoof` (lifted with the terminal roof, back as a ceiling when the camera is inside).
- The old rental deck beside the car park is garage P1 (`L.gar2`), P2 is `L.garage`.
- Koi ponds: `w_koi.js`. Basin below the floor (holes in the floor: `pondHoles` in `terminal.js`), bed shader with extra depth, caustics and fish shadows, fish as one instanced mesh with its own swimming shader, surface with ripples. Fish are steered while drawing, not by the simulation. `AL.koi.fish` for tests.
- The basin under the falls is `G.fall`, drawn also when the rest of the ground floor is left out.
- Cars far away: `cf0` to `cf4`, `cftaxi`, `cfvan2` in `m_vehicles.js`, same measures as the detailed ones (`BODY`). Keep both in step.
- Airport camera: one finger turns (`U.turn`), two fingers move (`U.drag`), pinch zooms, mouse: left turns, right or Shift moves. Check with real touches: `node touch.js`.
