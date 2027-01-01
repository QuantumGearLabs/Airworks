# AirWorks V5.0

Original 3D aviation sandbox. Serve the repository root as a static site (GitHub Pages works). All game files are self-contained, including Three.js r170 and a Canvas software fallback for browsers without WebGL.

## Flight and ground controls

- **W/S** increase/decrease throttle. **↓/↑** pull up/push down; **←/→** bank or steer. **A/D** yaw/rudder.
- **Space** wheel brakes on the ground / speed brakes in fixed-wing flight (helicopters: slow and descend).
- **F** flaps: lower takeoff and approach speeds. **G** landing gear. **C** camera.
- **E** interact. Hold E for timed rescue stages, and tap E to release water or supplies.
- **N** declare a pilot-reported Mayday at any compatible airport. **R** request ATC clearance or declare Mayday during an existing onboard emergency. **J** (hold) performs the current emergency checklist or final report. **X** emergency beacon (fire engine: audible siren).
- **H** or **Autopilot** button: cruise straight ahead at the current heading, altitude and forward speed. Available on planes and helicopters in established flight (at least 100 ft AGL). It never follows a route, turns toward a destination, takes off, lands or avoids collisions. Press H again or use a flight control to disengage immediately. Autopilot disengages on ground contact, low fuel/unsafe speed, the map boundary and loading a save.
- **P/Esc** pause. Helicopter throttle 46–54% holds altitude; ↑ moves forward, ↓ backwards.
- Takeoff: start at a gate, request taxi clearance, taxi to the hold point, request takeoff clearance, line up at the threshold, use most of the runway and then rotate. Extend flaps before the roll and retract gear and flaps after climbing. Landing: extend gear/flaps, match approach speed, align with runway and descend gently. The HUD shows glide path, alignment and approach speed. Ground effect and forgiving touchdown tolerances help with manual landings.

## SOS dispatch

Click **SOS dispatch** next to the radar, or access it through Airport services. Each incident lists its required vehicle and reward. Accept any compatible open mission; additional emergencies appear over time.

- Forced landing / remote medical evacuation: land close, hold E to stabilize, then hold E to board and land at any airport for handover.
- Offshore distress: hover 36–118 ft above the raft and hold E to operate the winch; transport survivors to any airport.
- Wildfire: use Canadair CL-415 or Bell 412, make two low-level drops by pressing E, reload at any airport if needed, and land at any airport for the final report.
- Runway engine fire: use the free Sentinel R-4 fire engine. Stop within 38 m of the wreck and hold E once to extinguish the fire and automatically attach the tow cable. Drive to the bright turquoise RECOVERY BAY with the wreck attached; stop inside the marked box and press E to unload, reopen the runway and finish the entire contract for one reward. No separate tow job or report is needed.
- Urgent patient transfer: collect at the specified airport in a medical aircraft and fly to any airport for handover (take off before handing over at the pickup airport).
- Missing survey aircraft: perform a low-altitude scan and relay the coordinates.
- Emergency supply drop: fly low across the marked zone, then press E to deploy supplies.

After completing SOS fieldwork, stop at **any airport** and hold E to hand over survivors or submit the report. The radar suggests the nearest available airport, but you can choose another. Refilling firefighting water is also allowed at any airport. Runway wrecks must still be towed to their local recovery bay, and ordinary passenger/cargo contracts retain their specified destinations. Existing saved SOS missions automatically use the flexible return rules.

The fleet has 22 vehicles, including the free fire engine. Progress, incident states and current rescue stage are stored in browser-local saves; V1 progress migrates automatically.

Three.js is MIT licensed; the copyright header and license are retained.


## Multiple runways

Twelve independently operable strips across five airports:
- Northport International: 36R/18L, 36L/18R, 06/24.
- Seabreeze Coastal: 36R/18L, 36L/18R.
- Westfield Regional: 36R/18L, 36L/18R, 06/24.
- Mountain Ridge: 36R/18L, 36L/18R.
- Falcon Air Base: 36R/18L, 36L/18R.

Choose the runway in the ATC panel and press R for clearance. When stopped at an airport, open **Airport services → Runways** and select a direction to assign a taxi route to the corresponding hold point. This does not teleport the aircraft. Connected taxiways, directional runway markings, threshold lights and approach indicators work for each strip. A runway emergency closes the specific affected runway; other strips can continue operating. AI traffic selects available runways, approaches, lands, taxis to the apron, then taxis back to its assigned departure runway. The player remains fully manual.

## In-flight emergencies and aircraft-aware ATC

After 65–120 seconds of airborne play, a random fault can occur: engine power loss, fuel leak, reduced control authority, landing gear jam (planes with gear retracted), rotor fault (helicopters), electrical smoke or onboard medical emergency (passenger-capable aircraft). These are fictional game mechanics, not aviation procedures. Open the onboard emergency panel, declare Mayday with R, hold J to complete the interactive checklist, and manually land and stop at any airport. Hold J again to report the emergency and restore systems. Fault state is saved separately from SOS contracts; recovery cancels it. Autopilot disengages during onboard emergencies.

ATC distinguishes fixed-wing aircraft, helicopters and ground vehicles. Helicopters use the existing marked H1 helipads and can reposition there via **Airport services → Helipad**. A helicopter clearance never reserves a runway. Fixed-wing Mayday calls reserve a suitable available strip and incoming AI goes around, while runway closures and grounded traffic remain respected. Ground rescue trucks receive ground-control instructions instead of takeoff/landing clearances. All flying and landing remain manual.

## Airport spawning

New games start with an airport chooser: Northport, Seabreeze, Westfield, Mountain Ridge or Falcon Air Base. An existing saved flight resumes directly without moving the aircraft. The **Spawn / Recovery** button opens the airport chooser at any time; moving or recovering keeps the current aircraft, owned fleet, money and world incidents, but cancels active contracts and onboard faults (as the original recovery feature did). Planes spawn at a free gate or remote stand when available, otherwise a parking apron; helicopters use H1 (or the apron when occupied); rescue trucks spawn on the service apron. Restarting through Maintenance requires confirmation and also opens the chooser.

## Expanded AI traffic

44 AI vehicles are assigned roles from shuffled decks containing every fleet vehicle, ensuring all 22 models appear with random assignments. Passenger, general aviation, cargo, medical, maritime rescue, search/relief, firefighting and airport ground recovery can all operate. Fixed-wing traffic uses the twelve runways and reserved parking stands; helicopters fly separate arrivals and departures at H1, hold or divert when a pad is unavailable, and ground rescue vehicles patrol airport service lanes or travel to a runway incident. Specialist aircraft can make advisory passes near compatible SOS calls without claiming or completing a player's emergency. Radar distinguishes planes, helicopters and ground units; ATC shows nearby callsigns and roles. Existing SOS, Mayday and airport-spawn systems remain available.

## Fire engine recovery navigation

Every airport now has a physical, paved recovery bay south of H1, with illuminated corners, a large sign, painted unloading area and separate service lane. The fire engine switches to a local airport map near its target, displays the target distance and steering direction, and shows the towed wreck instead of a stale incident dot. Both truck and wreck must be inside the bay and stopped to finish. Older fire jobs already at the cable or report stage remain playable.


## Day/night cycle and real-world aircraft

The default clock begins at 09:00 and advances one game hour each real minute. The 24-minute cycle includes sunrise, sunset, stars, sun and moon, and reduced nighttime visibility. Use the clock dropdown to hold daylight, dawn, dusk or night, or resume the live cycle. The world clock and lighting selections are included in normal saves; pausing stops the clock. All airports have illuminated runway edges, threshold/approach markers, blue taxiway lights, helipad lights and terminal windows. The rescue bay remains illuminated. L or the Lights button cycles automatic, on, and off for the aircraft landing lights and fire truck headlights; position/navigation lights and AI lights remain visible. WebGL adds a forward-facing spotlight; the Canvas fallback renders the sky, illuminated markers and model silhouettes without dynamic spotlight illumination.

The original fleet IDs and purchases are preserved. The models now depict stylized Cessna 182RG Skylane, ATR 42-600, Lockheed C-130 Hercules, Airbus H145, Boeing 737-800, Leonardo AW109, Beechcraft King Air 350, Airbus H225, Canadair CL-415, Bell 412, DHC-6 Twin Otter and the original fire engine. New purchasable aircraft: Cessna 172 Skyhawk (fixed gear), Airbus A320neo (passenger) and Boeing 747-8F (heavy cargo). Each model has its own approximate geometry and gameplay flight/capacity characteristics. These are deliberately compressed, unlicensed visual approximations and sandbox performance figures, not actual aircraft operating data or training procedures.

## Concorde (V3.8)

The Aérospatiale–BAC Concorde costs $25,000, the most expensive vehicle in AirWorks. Its capped game speed is 600 m/s (2,160 km/h; approximately 1,166 kt), faster than every other vehicle. It has 100 passenger seats, premium passenger role, four engines, delta wings and an animated droop nose. It burns more fuel and requires more room to turn and slow down than standard jets. Two Concordes also appear in the randomized 44-vehicle AI fleet.

F toggles the simulated low-speed nose/landing configuration; G controls the gear. Clean configuration permits supersonic speed. Space is a manually controlled in-flight speed brake on Concorde and a stronger wheel brake on the ground. These controls, the approximate Mach readout (speed divided by 343 m/s), specifications, price and model geometry are intentionally game-balanced, not actual Concorde operating procedures or engineering data. Use the normal runway and landing guides. Existing saves and purchases remain compatible.


## Operational ATC and terminals (V3.9)

Each civilian airport has four terminal gates (A1–A4) and four remote stands (S1–S4). Falcon Air Base has eight military stands (M1–M8), for 40 stands total. A moving airbridge connects at a terminal gate when a parked jet opens its door. Gate lights show occupancy or your assigned stand. B opens/closes the aircraft door while stopped on a free stand; the door must be closed before taxiing. New scheduled fixed-wing passenger and cargo contracts require opening the door and pressing E to load at the origin, then parking at a destination stand and opening the door and pressing E to unload. Existing saved contracts and SOS handovers keep their original workflow.

1. At your gate, press R to request a taxi route. Follow the waypoints on the local airport radar at low throttle, using arrows or A/D to steer and Space to brake. Select another runway/direction in Airport services → Runways if necessary.
2. Stop at the hold point. Tower automatically queues your aircraft and grants takeoff clearance when it is your turn. A busy or closed runway returns HOLD SHORT with a queue position; no further R presses are needed. Clearance reserves that runway and direction so AI cannot enter it.
3. Taxi onto the runway threshold and align. Set takeoff configuration with F and advance throttle with W. The roll display counts actual runway distance. Props must use 76%, jets 81%, and Concorde 85% of the strip before rotating. This leaves a short safety margin before the far end. Pull up manually when ROTATE appears; speed is still required. There is no automatic takeoff.
4. In flight, select the desired destination runway and press R when near that airport. ATC gives approach guidance, flight traffic warnings, hold/go-around instructions or an alternate suggestion. Mayday retains priority when the runway is physically clear.
5. Land manually, brake, request an assigned gate with R, and taxi to it. Landing on an uncleared runway costs $100 in game currency (an emergency is not prevented from landing). ATC does not steer, brake or land aircraft for you.

AI also taxis to departure thresholds, rolls along most of the runway, and occupies and releases parking stands. Airborne aircraft can collide with the player or each other; colliding aircraft visibly fall and emit smoke, and impact sites become rescue incidents (or close the affected runway). AI aircraft are replaced after recovery delay; player recovery is available after impact. These are fictional simulation mechanics, not real-world aviation procedures.


## Automatic runway queues (V4.0)

- A single R request at a gate assigns a taxi route; reaching the hold point automatically enters the departure queue. If the runway is clear, clearance is immediate.
- In flight, request landing once with R. Tower queues arrivals when necessary and issues clearance automatically when the runway becomes available. Follow the displayed amber holding route manually until cleared.
- The ATC panel shows queue position, number of waiting aircraft ahead, and whether the runway is busy or closed. The runway selector shows the pending request count per strip. Repeated R presses retain your existing place.
- AI departure and arrival requests share a FIFO queue on each runway. Mayday arrivals move to the front, but must still wait for physical runway traffic to clear. A closed runway remains unavailable until recovered.
- Cancel a waiting request with the ATC button or choose a different runway. A pending player request is saved, but AI traffic is regenerated when loading a save. Helicopter and ground-control procedures remain separate. ATC does not fly the plane, auto-brake, steer, or initiate takeoff/landing.


## Guided holding patterns and go-arounds (V4.1)

When an arrival request is queued, the radar automatically zooms to a marked racetrack circuit beside the selected airport. It chooses a reachable entry waypoint, checks the route against the map boundary and other runway surfaces, and scales turn radius to the aircraft. The amber HUD displays the next bearing, turn direction, distance, target speed and target altitude. Keep the runway clear until the tower issues clearance. If you approach too fast, reduce throttle with S and hold Space for the manual in-flight speed brake; release it once near the target speed.

When cleared, the amber holding route disappears and a green final-join waypoint takes over if needed. Continue to the runway manually. The queue remains assigned even if you overshoot the airport; aircraft farther than 7.8 game-kilometres cannot reserve a strip, allowing nearby traffic to proceed. The queue position and holding waypoint survive saves.

If you miss or approach too fast after clearance, press Y or select **Go around** in ATC. This releases the runway, acknowledges your new holding request, and allows at least 20 game seconds before a new clearance can be issued. You must turn, increase altitude if necessary, slow down and steer onto the circuit yourself. Existing straight-ahead autopilot behavior is unchanged. These are stylized game mechanics, not instructions for operating real aircraft.


## Military aviation (V4.2)

Falcon Air Base (FAL) is the fifth airport, with a 1,950 m main runway, a second parallel runway, eight marked military stands, operations headquarters, hangars, shelters, radar installation, helipad and a recovery bay. Runways, ground routes, ATC clearance queues and holding circuits operate as at the other airports. Civilian aircraft can land there and use ordinary airport services.

The military inventory includes six new flyable aircraft, plus the existing C-130 Hercules:
- T-6 Texan II ($1,200), an affordable military trainer.
- F/A-18 Hornet ($10,900), twin-engine fighter jet.
- F-35 Lightning II ($17,900), single-engine fast jet.
- C-17 Globemaster III ($10,500), heavy airlifter with animated loading ramp.
- E-3 Sentry ($9,800), four-engine survey aircraft with animated radar dome.
- UH-60 Black Hawk ($3,500), utility helicopter compatible with rescue and transport assignments.

The original Concorde remains both the fastest and most expensive aircraft. Model geometry, speeds, prices and other specifications are stylized game approximations. The two fighter jets use stronger acceleration, speed brakes, cockpit canopies and engines; flight remains fully manual with the same takeoff roll rules.

At Falcon, open **Airport services → Military**. Use **Fleet** to acquire a compatible aircraft. Assignments include four-ring flight training, three-sector air patrol (press E to report each sector), airborne radar survey (hold E to scan each sector), and humanitarian relief airlift to civilian airports (use doors and cargo loading/unloading at stands). Fly the purple radar markers while meeting displayed altitude and speed ranges, then return to Falcon and file your report for training, patrol or survey. The game saves active military assignments, checkpoint progress, owned vehicles and completed assignments. AI military traffic travels between Falcon and the other airports.

These are fictional, non-combat military aviation operations; no weapons or combat missions are included in this update.

## Air operations and overseas expansion (V4.3)

The sixth airport, **Oceanic International (OCE)**, is on a separate offshore island. The sea has a separate blue surface and visible ripples; open-water touchdowns cause a crash. All 22 flying aircraft can accept an international aircraft ferry contract to or from OCE, even if they have no passenger or freight capacity. Passenger and freight aircraft can also accept international transport contracts. Ground rescue vehicles remain ground-only.

Military dispatch at Falcon now includes:
- **Hostile aircraft interception:** approach a moving fictional contact, hold E for three seconds to verify its generated QG radio code, then maintain formation until the escort is completed. Return to Falcon.
- **Drone interception and target range:** verify each fictional unmanned target, then press Q for an arcade pulse while in the displayed game contact range. Three targets and a finite charge supply; V releases visible flares during simulated warnings. This is abstract arcade gameplay, not real aircraft weapons or operational procedures.
- **International military escort:** rendezvous with and escort a friendly transport headed toward OCE.
- **Aerial refuelling qualification:** fly a compatible military fixed-wing receiver, press U to call a tanker, manually approach the green rendezvous ring, then press T to connect. Fuel transfers gradually and disconnects if formation is lost. Press U to cancel or T to disconnect. Receive 25% fuel for the qualification before returning.
- **Tanker support:** purchase the flyable KC-46 Pegasus ($11,500), accept the assignment, and fly steadily while the AI receiver joins. Press T when the receiver is ready; transfer at least 30% and return. Aircraft lose the fuel they transfer.
- **Naval aviation qualification:** two offshore stationary carrier decks (CV-01 Vanguard and CV-02 Horizon). Fly a fighter or military helicopter, use R near the carrier, land and stop. E logs the landing. For fighters, R while stopped on deck positions the aircraft for a simplified launch run; manually accelerate and rotate. Return to Falcon for payment.

The fleet now has 23 vehicles and 46 randomized AI traffic roles, including two tanker racetracks. Active contracts, fuel and progress are saved; after reload the fuel connection must be established again. Carriers are static arcade decks rather than full naval simulations. All specifications, radio codes, weapons effects and mission mechanics are stylized fictional game abstractions.

## Airport expansion & waiting activities (V4.4)

Every airport now has six independently selectable runways: Northport International (NPT), Seabreeze Coastal (SBR), Westfield Regional (WFR), Mountain Ridge (MTN), Falcon Air Base (FAL) and Oceanic International (OCE). That is **36 runways**, up from 14, with the original runway IDs preserved for saves. Each site has new runway lights, threshold markings, signed holding points, a shared taxiway spine and individual runway status in the ATC picker. Local radar automatically fits the expanded airport and labels both ends of each strip; regional roads route around airport footprints. The longer new strips offer more space for heavy jets.

When waiting for departure or landing clearance, the ATC panel shows **While waiting**. All activities are optional, the simulation and runway queues stay live, and completion is never required to depart or land.

- **Radio readback:** select the currently assigned runway shown in ATC; then confirm the type of clearance requested. Incorrect answers can be retried.
- **Departure checks:** stop at a hold point and run three timed aircraft-system checks (instruments, flight controls, fuel/lights). Movement cancels the current check so the player can attend to taxiing. 
- **Arrival holding practice:** maintain the displayed holding speed and altitude manually for eight seconds; progress falls when outside the target range. The game does not turn, accelerate or land the aircraft for you.
- **Clear alternate:** when another strip is available, optionally request it. In flight, ATC issues fresh approach guidance. On the ground, manually taxi to the new hold point; there is no teleportation or automatic steering.
- Completed optional checks are counted in saved progress and shown in Airport services → Services. Pending checks survive reload; when clearance is issued the panel closes immediately.

The enlarged runway surfaces use instanced rendering. Holding circuits consider neighboring strips, alternative positions and map boundaries; the manual flight controls remain unchanged. The existing 46 AI vehicles use all six airports and their expanded runway queues.

Regression checks exercised all 36 runway surfaces and taxi paths, 1,224 aircraft/runway/direction holding circuits, new-runway takeoffs and landings, ground and aerial alternate requests, timed inspections, save/reload, automatic runway clearance, and the prior military, rescue, refuelling and international missions. These remain fictional simulator mechanics.

## Easier aerial refuelling (V4.5)

Refuelling is now AI-assisted on the **other aircraft's** side, not automatic player driving. Request it with **U** as an airborne compatible military fixed-wing aircraft; an available tanker leaves its normal orbit, flies toward you at a separated altitude, then settles in front while matching your speed, altitude and heading. Fly steadily above 300 ft in the aircraft-specific green speed range shown in the panel. Existing manual controls and optional straight-and-level H autopilot are unchanged.

Press **T** immediately to arm the connection, or press it when the green READY indicator appears. The armed connection attaches when you reach the join zone, without repeated key presses. This larger game-only join zone permits substantially more error in speed, altitude, position and heading while retaining a minimum physical gap. Transfer is now 8 percentage points per second (previously 4). A brief drift pauses fuel flow for up to three seconds before disconnecting and automatically re-arming the rendezvous. Press T to disconnect/disarm manually, or U to cancel the request. When the tank is full, the tanker flies continuously back toward its orbit rather than jumping there.

The refuelling panel and zoomed formation radar show the tanker or receiver, join zone, altitude and speed error, heading difference, connection state and fuel progress. The 3D join ring is larger and changes colour when ready. Actual unsafe proximity still causes a collision and cannot transfer fuel. Existing emergencies and landing requests can interrupt refuelling; loading a save requires re-arming the connection.

As the KC-46 tanker pilot, accept Aerial tanker support at Falcon, fly steadily and press T to arm while an AI receiver joins behind. The speed envelope is wider and transfer is faster. The fuel is deducted from your own aircraft as before; the 30% support contract and 25% receiver qualification objectives remain unchanged.

Automated flight tests cover the AI's continuous inbound rendezvous, full transfers for Hornet, Texan, Hercules and Lightning (including manual steady flight without autopilot), player-tanker support, short drift/rejoin, save restoration, too-close rejection and return to orbit. These are intentionally forgiving fictional simulator mechanics, not real flight or refuelling procedures.

## Refuelling hold (V4.6)

When flying a compatible military receiver or tanker, open the AERIAL REFUELLING panel and set an airspeed in knots and altitude in feet above ground (AGL). Click Set targets, or Use current to capture your existing speed and altitude. Press **M** (or Enable hold) to engage. The aircraft gradually captures both targets using thrust, pitch and speed brakes while you retain manual steering with A/D or the left/right arrows. Targets are limited to safe refuelling ranges for the aircraft. You can change them while the hold is engaged. Press **U** to call a tanker and **T** to arm the connection, as before. The hold remains active after refuelling finishes until you exit it. Press M or H, change throttle or pitch, use Space, or request ATC clearance to return to manual flight; emergencies, unsafe flight and ground contact also cancel the hold. Target presets are saved, but an active mode is never automatically re-engaged when reloading.

## Moving carriers (V4.7)
Vanguard and Horizon are moving floating airports, each with a 1,500 m ship, 1,380 m flight deck, four helipads, eight parking stands, and six dedicated AI aircraft. Fighters, helicopters and light aircraft may spawn, land, refuel, accept compatible contracts and use deck services. Large transports and airliners remain at land airports. The deck moves relative to the world; landed aircraft travel and rotate with the ship. Request clearance with R; busy decks queue automatically. For fixed-wing launches, manually taxi to a launch end or choose a launch position in the Runways tab, then complete the deck roll and rotate. Land with clearance, aligned with the deck; a game-style arresting system stops fixed-wing aircraft. Helicopters can select from four helipads. AI deck flights use separate trajectories, holding and takeoff/landing reservations.
Stop on deck and press Z to exit; W/S walk, A/D or arrows turn, E interacts near the aircraft or bridge. Use Drive carrier to take the helm immediately; W/S changes engine order, A/D or arrows steer, Space stops. E leaves the bridge. Z or Return to aircraft boards your parked aircraft. The ship resumes an ocean patrol when you leave helm control. Ship positions, headings, speed, aircraft and crew mode are saved. The navigable water boundaries protect the ships from land and each other.

## Carrier interiors, aircraft elevators and lighting (V4.8)
Carriers now have raised, hollow hulls with an explorable lower-level hangar, forward flight operations rooms, passageways, crew quarters and maintenance stations. Press Z to exit an aircraft. Use Enter carrier interior / Return to flight deck, or walk to a marked stairwell and press E. Walk inside with W/S and turn using A/D or arrows. Walls, bulkheads and furniture block movement; use the open passageways. C changes camera.

Each ship has two physical aircraft elevators with safety rails. While stopped aboard the carrier, select Lower aircraft to hangar to request a tow to the nearest available elevator, then watch the platform lower and the aircraft park inside. Use Raise aircraft to deck to reverse the process. Aircraft cannot be flown from inside or during a transfer; wait for clearance and return to the flight deck first. You can watch the tow and elevator on foot or from the aircraft camera. Use Z to reboard after the transfer. Parked aircraft and ongoing lift movement are saved. A dedicated fighter on each carrier also uses an aircraft elevator during its AI operations.

The decks feature runway edge, centreline, end, taxiway and helipad lighting, navigation lights, mast beacons, interior lighting and two sweeping searchlights per ship. Ship lights and Searchlights cycle AUTO / ON / OFF from the carrier panel. AUTO illuminates the ship at dusk or night; interior lighting is always available.


## Carrier airport operations & Mayday (V4.9)
Both moving carriers now support the normal airport operations workflow: request ATC, declare a pilot-reported emergency, priority approach and landing, parking stands and manual taxi guidance, passenger/cargo loading, refuelling, military assignments and SOS dispatch. Select the naval flight deck panel's **Declare MAYDAY (N)** button in range, or press N. A randomly triggered onboard fault can also be declared with R. Hold J for the simulated checklist, then fly manually and land with clearance. Once stopped, hold J again for the free incident report and systems restoration. A compatible helicopter gets a clear helipad instead of runway clearance. Large aircraft that cannot fit the carrier must use a land airport.

Carrier traffic gives airborne Mayday aircraft priority: new AI departures hold, taxiing aircraft return to stands, and airborne AI on final waves off when safe. The queue automatically issues a clearance once the deck is genuinely clear; it never clears a blocked runway. Y requests a go-around and keeps priority, and the cancel-queue button lets you transfer elsewhere. No steering or automatic braking is applied to the player for ATC. On landing, press R or Request parking / gate, follow the taxi waypoints manually and stop at the reserved stand before opening the door with B and loading or unloading with E. Airport services include maintenance/refuelling, fleet and compatible contract selection.

A carrier flight-deck crash/SOS closes the runway, withdraws existing fixed-wing clearances and activates red deck closure lights. Wrecks and their recovery bay move with the ship. While parked on the carrier, use Airport services → Fleet to select the free Sentinel fire engine, then SOS dispatch to accept the deck incident. Drive to the wreck, hold E to extinguish the fire and attach the tow, drive to the turquoise recovery bay, stop both vehicles within the box and press E to finish. The runway reopens only after recovery. Helipads remain independently usable when clear. Hangar aircraft must be raised to deck level for flight/airport services. The carrier queue, parking route, fault and rescue progress are saved.

## Bayworks Naval Shipyard (V5.0)
A large coastal naval shipyard, south of Seabreeze, has two full-length carrier berths (B1/B2), concrete quays, fuel tanks and piping, working dock cranes, illuminated approach buoys, harbor tugs and mooring lines. The shipyard is marked on the regional radar; in bridge mode the radar becomes a harbor navigation map.

1. Board a carrier and choose **Drive carrier**. Use W/S to set engine order, A/D or arrow keys to steer and Space to stop.
2. In **Shipyard & Engineering**, select **Request shipyard berth**. The closest unoccupied berth is reserved and its amber tug pickup point, distance and bearing appear on the map.
3. Navigate toward the marked pickup point. Once within range, choose **Dock with harbor tugs**. The physical tugs approach, align and slide the carrier into its berth without teleporting. Alternatively, manually approach the berth parallel to the quay, slow down, and use the same docking button for the final mooring. Cancel at any time before docking to recover manual helm control.
4. Once MOORED, choose **Refuel ship**, **Repair hull**, or **Refuel aircraft**. Work takes time, charges only for completed work, and can be stopped. Ship fuel and hull condition are independent from the parked aircraft. A carrier with no money and low fuel can request a slow free reserve refill to 25%. Low fuel reduces the carrier's underway speed, and shore/obstacle contact damages the hull.
5. Choose **Cast off / depart** when service is finished. Tugs move the carrier clear of the quay to the offshore pickup point; resume helm control or normal patrol. Aircraft elevators, flight deck, airport services and emergency dispatch remain functional while docked. Unattended carriers low on fuel can reserve available berths and automatically refuel/repair for their own AI operations. The shipyard is protected by collision checks; tugs hold if another vessel obstructs the channel.

Mooring reservations, carrier fuel, hull condition, tug stages and ongoing servicing are saved. Older saves default to full ship fuel and hull condition. If a saved vessel was where the new quay was constructed, it can be moved a short distance offshore to preserve the ship and onboard player.
