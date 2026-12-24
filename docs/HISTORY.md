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
10. In progress: one simulation for everything, jobs as games (see `PLAN.md`).

## Bugs worth remembering
- People jumped 72 m when leaving through doors: indoor and outdoor frames differ (`qz` in stepWalk).
- 800 people were invisible: the renderer had a lower limit than the simulation.
- B and C emptied after 12 minutes: departures were stuck behind runway crossings.
- Missed flights rise whenever people get more to stop for before security. Re-run `late.js` after such changes.
- Two views shared the key `a_gate`, so "Gates" showed the approach road.
- When the detailed aircraft is taken away while people are inside it, cleaners must still report finished (`onGone`), or the flight never boards.
