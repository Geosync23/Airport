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
- `sim.yieldTo`: a position that vehicles give way to.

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
- `AL.cabinPA` (`m_cabin_pa.js`) shows the announcement caption inside any aircraft from its real state. `AL.cabinSay(who,text,secs)` adds one; `AL.noPA=1` keeps it quiet.
- `AL.CAB.stage(k,ctx)`: camera, speech bubbles, buttons, taps and dragging in aircraft coordinates. Start a new cabin scene from this. `ctx.aboard=1` leaves the player in the cabin between scenes.

## Drawing
`core.js` (geometry and material helpers), `skin.js`, `exterior.js`, `cabin.js`, `cockpit.js`, `cutaway.js` = the detailed aircraft. `airport.js`, `shops*.js`, `islands.js`, `terminal.js`, `w_*.js` = buildings. `people.js`, `m_vehicles.js`, `m_planes.js`, `m_trains.js`, `movers.js` = everything that moves, instanced. `app.js` = airport views, tapping, cards, boards, radio, link between simulation and detailed aircraft (`heroSync`). `main.js` = start-up, sky, cameras, input, frame loop.

## Games
`play.js` holds the player character, controls, camera, phone, story engine and menu. `m_*.js` are games registered in `AL.MODES`. See `GAMES.md`.

## Budget
Wide view about 2.7 to 2.9 million triangles and 550 draw calls. Do not add much to it. Merge static geometry, instance anything repeated, allocate nothing per frame.
