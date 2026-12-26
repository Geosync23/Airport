# History

1. Detailed A320-size aircraft with a scripted flight.
2. The airport simulation around it (14 gates), radio, boards, follow a passenger.
3. Arrivals and departures made busy; roads fixed.
4. One Flight Home, a third-person traveller story.
5. The Floor, Burrow, Wrong Bag.
6. 30 gates, concourses B and C, detailed shops; On Time, Open All Hours, Tower, Tug Life, Cabin Crew.
7. Sky bridges replaced by the elevated air train.
8. Lead-in: parking, village, Harbour Link, hangar and cargo edges; about 6,000 people.
9. Main terminal 72 m deeper: garden hall, Terraces, Globe plaza. Version live on 24 December, first commit here.
10. One simulation for everything (24 and 25 December). The separate flight is gone; any aircraft can be watched, entered, cut open. Jobs, moments and Story of a Flight; airport manager with campaign; eight journeys; pilot, cabin, tower, maintenance, ground crew and airport team games; settings with inverted look; view from above; roomier cabin with airline liveries; about half the drawing load.
11. Main menu rebuilt on the pattern of the train station's (25 December).
12. Baggage claim rebuilt: five themed carousels, four gardens, services, customs wall, a ceiling that appears from below.
13. Arrivals hall furnished (market, living room, coloured lines), second drop-off road with a planted median, shuttle island, app-ride pickup centre.
14. Car rental moved off site with shuttles, busway, building and yard; koi ponds rebuilt; one finger turns, two fingers move.

## Bugs worth remembering
- People jumped 72 m when leaving through doors: indoor and outdoor frames differ (`qz` in stepWalk).
- 800 people were invisible: the renderer had a lower limit than the simulation.
- B and C emptied after 12 minutes: departures were stuck behind runway crossings.
- Missed flights rise whenever people get more to stop for before security. Re-run `late.js` after such changes.
- Two views shared the key `a_gate`, so "Gates" showed the approach road.
- When the detailed aircraft is taken away while people are inside it, cleaners must still report finished (`onGone`), or the flight never boards.
- Ground crew waited exactly in the lane between two stands, so no driven train could leave a gate. They now stand beside it, and people step aside for vehicles.
- The old tug could not reach the lanes: its wall was at z -26, the lanes are at -30 and -33.6.
- Two vehicles giving way to each other waited for ever: `sim.yieldTo.wait` and a two second limit when both are stuck. Later the limit let them drive through the player; now they go round (`passBy`).
- `tools/thumb.js` drives with real touches from a clumsy thumb. It found what the autopilot never did: circling in front of the tunnel, long trucks that could not take the bends (their steering lock is now set by their length), carts cutting through waiting tugs.
- The planted median flickered: its paving lay at exactly the height of the road below. Found the same on a rug, two carpets and the door posts (`tools/flicker.js`).
- Cars that will drive slowly later must not start slowly: the deck cars held up the main road for hundreds of metres.
- One generic model for all distant cars made vans and tall cars change size when zooming.
- The paper planes flew backwards since they were made: check the direction of travel against the nose (-z).
