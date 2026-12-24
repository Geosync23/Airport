# Puffin Bay airport simulation: contract between modules
Read `js/core.js` (helpers, conventions), `js/ap/layout.js` (ALL coordinates) and this file first.
Classic scripts, no build step, global `THREE` r160 (UMD) and `AL`. Everything procedural (no external assets). Files go in `js/ap/`.
Target device: a HIGH-END PHONE (WebGL2, touch). Budget for the whole frame: <350 draw calls, <1.6M triangles, no per-frame allocations.
Look: cute, crisp, warm toy diorama; same family as the existing `js/airport.js` and the Puffin aircraft (white / navy 0x1b2a49 / orange 0xf2742b / teal). PBR standard materials, vertex colours, merged batches. NOT AL.mat (that is only for the aircraft).
Invented brands only. No real airlines, companies or people.

## Clock
`sim.t` = seconds of motion since start. The airport clock runs 12x faster than motion: `sim.clock` = minutes of the day (0..1440). People walk ~1.6 m/s in motion time. User speed 0,1,2,4,8 multiplies dt.
Sim runs at a fixed 0.1 s step. Renderers interpolate: position = lerp(prev, cur, sim.alpha).

## State written by sim.js (headless), read by the renderers. `const sim = AL.sim`
people (structure of arrays, capacity sim.P.cap ~3200; slot is free when on[i]==0):
  P.on, P.x,y,z, P.px,py,pz (previous tick), P.yaw, P.pyaw,
  P.act   0 stand, 1 walk, 2 sit, 3 use counter/phone (arm forward), 4 arms up (body scanner), 5 lift/carry with both hands, 6 wave wands (marshaller), 7 sleep (sit, head down), 8 eat/drink (sit)
  P.spd   metres/s, for the leg cycle
  P.role  0 passenger, 1 pilot, 2 cabin crew, 3 gate/check-in agent, 4 security officer, 5 ramp worker (hi-vis, ear defenders), 6 cleaner, 7 shop staff, 8 driver/casual (meeters, taxi drivers), 9 police, 10 mechanic, 11 caterer (whites), 12 fire crew
  P.look  uint32 random seed: skin, hair, clothes, height, child (if (look&31)==0)
  P.bag   bitmask: 1 backpack, 2 roller cabin bag (trails behind the right hand), 4 big suitcase (wheeled, beside), 8 coffee cup, 16 phone, 32 shopping bag, 64 neck pillow, 128 bag trolley
  P.lvl   0 ground hall F0, 1 F1, 2 mezzanine F2, 3 outside on the ground, 4 on the sky bridge / kerb viaduct (F1 but outside), 5 in a jet bridge, 6 inside the hero aircraft (world coords), 7 inside a vehicle (not drawn), 8 inside a tram or train (drawn)
bags (SoA, cap ~2600): B.on, x,y,z,px,py,pz, yaw, look (uint32: colour/type; type = look%6: 0-2 hard case S/M/L, 3 duffel, 4 box, 5 golf/odd-size), lvl (0 F0, 1 F1, 3 outside, 9 hidden), sel. y = the surface it lies on.
vehicles: `sim.veh` = array of objects {id,type,x,y,z,yaw,pitch, px,py,pz,pyaw, on, look, a (0..1 animation: loader belt angle / catering box height / stairs), run (belt moving), load, brake, blue (flashing lights), lvl}
  types airside: bagtug, bagcart (trailer, separate object per cart), loader, fuel, catering, gpu, water, lav, pushtug, van, cleanvan, follow, fire, bus
  types landside: car, taxi, van2, coach, police
trains: `sim.trains` = [{line:'rail'|'tram', x,px,z,y, dir, doors 0..1, len, on}] x = centre; rail set: 4 cars of 22 m; tram: 2 cars of 12 m.
planes: `sim.planes` = array {id, on, hero, x,y,z,yaw,pitch,roll (degrees, same signs as AL.S), px,py,pz,pyaw, livery 0..5, reg, gear 1 down, flap 0..1, spoiler 0..1, rev 0..1, n1 0..100, beacon,strobe,landing,taxi (0/1), doors {L1,CF,CA,R1,R4} 0..1, steer, v}
  hero planes are drawn by the detailed aircraft model: renderers must SKIP p.hero.
gates: `sim.gates[i]` = {jet 0 retracted..1 docked, flight|null, status}
belts: `sim.beltOn` {name:0|1}; `sim.carOn[5]`; lanes: `sim.lanes[k]` {open, alarm}
flights: `sim.flights` array {no:'PB 214', airline 0..5, dir:'A'|'D', city, code, sched, est (minutes of day), gate (index), status text, carousel, desk:'1-4', ...}
airlines: `AL.sim.AIRLINES` = [{name,code,call,color,color2}] 6 entries: 0 Puffin (navy/orange), 1 Mistral Air (teal/white), 2 Northern Lights (deep purple/green), 3 Sunhop (yellow/red), 4 Kestrel Regional (dark green/cream), 5 Bluefin Airways (blue/silver)
radio: `sim.radio` ring of {id,t,clock,freq:'atis'|'del'|'ramp'|'gnd'|'twr'|'app'|'dep'|'ops', from:'ATC'|'PILOT'|'OPS', who (callsign or station name), text (display), say (text written out for speech), voice (int seed)}; `sim.onRadio(fn)` subscribes.

## View layers
`AL.layers` = {mode:'roof'|'open'|'ground', inside:0|1}. roof: everything as built. open: roofs, tram ceiling and roof structure hidden so F1 is seen from above. ground: also hides F1 floor/walls/shops, viaduct and sky bridge so F0 (baggage hall, claim) is seen. People/bags/vehicles with a level that is hidden must not be drawn.
