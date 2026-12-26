# Sheppard subway pilot

Choose **Subway** in Toronto Train Driver. Select a direction and choose manual or automatic driving. **Explore** opens ten viewpoints. **Routes** saves the subway run separately from GO and UP, closes subway audio and returns to the shared line selector. The subway pauses surface rendering. W and S control power and brakes. X coasts, D operates doors, C switches cab, windshield and station views. T selects time compression, M changes the map, H cycles instruments and A toggles autopilot. The emergency brake uses Backspace. The graphics selector limits pixel density. Daylight and weather settings apply only to outdoor routes.

## Platform waiting areas

The [TTC equipment list](https://www.ttc.ca/riding-the-ttc/safety-and-security/Designated-Waiting-Area-DWA) and [Bayview platform photographs 004 and 005](https://ttcmapper.ca/bayview/) informed the waiting areas on Line 4. Each active platform has a suspended sign, extra lighting, seating, a column phone, an intercom and a camera. The equipment is scenery. Placement, colours, sign layout and dimensions are estimates. The model uses the same fixtures at all five stations.

## How the station references affected the build

The [TTC platform edge door study, Line 4 Stations table, page 130](https://www.toronto.ca/legdocs/mmis/2025/ttc/bgrd/backgroundfile-256301.pdf#page=130) lists a ceiling height for each station. The model uses those values above the platform edge, with a raised centre at Leslie and aluminium panels at Don Mills. The panel spacing, slope, wall colours and 1.06 m platform height above the rails are estimates. The structural slab over the tracks sits above the passenger ceiling.

| Platform | Ceiling above platform | Track wall | Reference and model details |
| --- | --- | --- | --- |
| Sheppard–Yonge | 3.71 m | Warm grey #93877b on the outer side | [Eastbound platform](https://commons.wikimedia.org/wiki/File:Sheppard_Yonge_Platform_02.jpg) and [closed centre platform](https://commons.wikimedia.org/wiki/File:Sheppard-Yonge%27s_unused_platform_%2839297370490%29.jpg). Open centre with concrete columns and beams. The occupied south platform is on the right. |
| Bayview | 3.50 m | Brown-grey #88786d | [Platform view](https://commons.wikimedia.org/wiki/File:Bayview_TTC_Subway_station,_April_8_2026_%2802%29.jpg). Stainless steel supports, smooth floor with geometric markings, open strips in the slatted ceiling. |
| Bessarion | 3.69 m | Neutral concrete #918e84 | [Eastbound wall](https://commons.wikimedia.org/wiki/File:Bessarion_Station_Eastbound.jpg) and [platform](https://commons.wikimedia.org/wiki/File:Bessarion_Station_Platform,_November_2021.jpg). Glossy red columns and [red divider](https://ttcmapper.ca/bessarion/), small dark diamonds in the floor, pale slats and exposed services. |
| Leslie | 3.33 m | Dark warm grey #665950 | [Centre platform](https://commons.wikimedia.org/wiki/File:Leslie_Station_Platform_2,_November_2021.jpg) and [Micah Lexier’s Ampersand](https://commons.wikimedia.org/wiki/File:Leslie_TTC_station_Micah_Lexier_ampersand_tiles.jpg). Warm slatted canopy and grey floor bands. Original lettering on a passenger-side panel evokes the tile installation. Panel placement is illustrative. |
| Don Mills | 3.50 m | Warm stone-grey #ac9783 | [Platform](https://commons.wikimedia.org/wiki/File:Don_Mills_TTC_Subway_station,_April_8_2026.jpg), [train against track wall](https://commons.wikimedia.org/wiki/File:TTC_Toronto_-_6416_-_Line_4_Sheppard.jpg) and [tail track](https://commons.wikimedia.org/wiki/File:DonMillsStationTailtrack.jpg). Charcoal tiled columns, peach floor, rust bands and bronze-coloured inlays. |

The black signs hang along the platform edges. The track walls use a thin plum stripe and smaller name plates. These are original procedural materials. The reference photographs are linked for comparison and are not packaged with the game.

## How the tunnels are built

- [Canadian Consulting Engineer](https://www.canadianconsultingengineer.com/features/award-of-excellence-sheppard-subway-tunnels/) describes twin earth-pressure-balance drives and 3.9 km of bored route. [Tunnelbuilder's Sheppard construction entry](https://tunnelbuilder.com/Archive/Projects.aspx?amp%3Bprojectcode=hr%2F18&page=30) specifies a 5.2 m inside diameter, 1.4 m rings and seven segments including a key. The model renders the occupied bore, with a staggered key and recessed bolt details. The exact segment angles and fastener layout are estimates.
- The [City archives](https://www.toronto.ca/explore-enjoy/history-art-culture/online-exhibits/web-exhibits/web-exhibits-transportation/the-ttc-100-years-of-moving-toronto/sheppard-subway/) show cut-and-cover construction. Station boxes, straight-sided approaches, the [enclosed East Don crossing](https://transittoronto.org/subway/5110.shtml) and [crossover chambers](https://transittoronto.org/subway/5121.shtml) interrupt the bored sections. The sequence and type of structure are based on records. Boundary distances in infrastructure.js are approximate. The centreline follows the TTC schedule shape. There is no surveyed vertical profile.
- The [Canadian Precast Prestressed Concrete Institute](https://wsmtp.cpci.ca/en/about_us/project_month/november_2004/) describes double ties on four 300 mm elastomer pads 75 mm thick. The pads use simplified rectangular geometry. The [track installation paper](https://www.scribd.com/document/400409648/Track-Installation-Sheppard-Line) informs the tie pitch and crossover sequence. The [TTC milling specification](https://pw.ttc.ca/-/media/Project/TTC/DevProto/Documents/Home/Public-Meetings/Board/2024/April-11/15_Procurement_Authorization_Subway_Track_Rail_Milling_Services.pdf#page=4) gives a 1,495 mm gauge between rail faces.
- The [westbound service](https://www.ttc.ca/routes-and-schedules/4/1) uses trip 51261189, shape 1133795. Its 54 points reverse the eastbound shape. The nominal Leslie positions differ by 144.2 m, so trains stop at a common physical station centre. The model uses the north track westbound and crosses to the south platform at Sheppard–Yonge. Crossover geometry and platform assignments are estimates. Other switches are scenery. The platform camera follows four separate cars with opening door pairs. The exterior uses [side](https://commons.wikimedia.org/wiki/File:Toronto_Rocket_Front_closeup.jpg) and [front](https://commons.wikimedia.org/wiki/File:TTC_Toronto_-_6416_-_Line_4_Sheppard.jpg) references. The cab desk and stop markers are illustrative.

- The [eastbound trip](https://www.ttc.ca/routes-and-schedules/4/0) uses [TTC GTFS](https://open.toronto.ca/dataset/ttc-routes-and-schedules/) trip 51260973, shape 1133789. The scheduled distance is 5,347 m. The subway has no timetable or lateness penalty. Manual boarding takes at least three seconds. Autopilot closes the doors after eight seconds of boarding. The separate closing cycle lasts 1.7 seconds. Each stop awards up to 90 points for marker accuracy and 10 for pace. Each run between door cycles has a 20% margin over its directional autopilot time. Each additional 5% costs one point, rounded to the nearest point. No extra points for going faster. Boarding, door closing and pauses are excluded. Each leg starts fresh. Missing an intermediate stop earns zero and the train continues. Missing the terminus ends the run. Using automatic driving while moving inside the final 600 m earns zero for that stop. Speeding more than 3 mph over the limit costs 0.5 points per second plus 0.15 per additional mph. Fractions carry over across the trip, and the displayed total cannot drop below zero. Contains information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-licence/).

## Cab motion and sound

Line 4 uses synthesized electric motor, gear, wheel, brake, ventilation and airflow sounds. The gain, pitch and reflection times are estimates. The position of the cab on the track controls how the sound changes near stations and between bored and rectangular sections. Airflow swells near the tunnel fixtures. Opening the doors raises station ambience. The platform camera brings up the exterior rail noise.

The driving camera widens by up to six degrees at speed. With reduced motion enabled in the operating system or browser, the driving view keeps a fixed field of view and the added suspension motion is disabled. Track curvature and manual camera controls remain active.

## Platform passengers

Switch to the station camera with C to watch passengers board. The crowd sizes are illustrative. Riders use the same car spacing and door locations as the rendered train. When the train stops off the marker within the permitted tolerance, riders adjust along the platform before stepping across the edge. Boarding animation finishes inside the three-second manual minimum. The rest of the eight-second automatic dwell is unchanged. The model omits alighting and does not change train mass or scores.

## Opposite trains

Bayview, Bessarion and Leslie show trains across the island platform. The other train follows a recorded run of the simulator's automatic driver with the same acceleration, braking and eight-second boarding time. The three-minute headway and relative departure times are illustrative. The player has no timetable. Passenger movement and wheel sound follow the opposite train. Pausing or resuming preserves its position. The trailing cab has dark headlights and red upper marker lights. See the [TTC car photo on page 13](https://pw.ttc.ca/-/media/Project/TTC/DevProto/Documents/Home/Public-Meetings/Board/2017/November-28/2018-2027-TTC-Capital-Budget-Presentation1.pdf#page=13). Lighting levels are estimates. Neither terminal has simulated opposing service because the turnbacks and shared approach are outside this model.

Passengers step off at intermediate stations and at the end of the line. The animation uses separate doors for people getting on and off. At the terminal, the final score and running time stay fixed as the last passengers leave.




## Tunnel signals

The bored sections include single-head automatic signals. The single housing and green indication follow the [Toronto subway signalling guide, pages 2 and 5](https://transittoronto.ca/archives/reports/signals.pdf#page=5). [The system overview](https://en.wikipedia.org/wiki/Signalling_of_the_Toronto_subway) describes fixed blocks on the Sheppard line. The positions and appearance in this game are illustrative. The game has no train ahead in the same bore, so these signals remain green. They impose no new stop, timetable or scoring rule. Junction signalling and occupied blocks are outside this model.



## Manual stopping guide

In the final 350 metres, apply a brake setting to see where the train would stop if you held it. The dot moves left for a short stop and right for an overshoot. The centre tick marks the ideal stop. The green band covers the three metres on either side where the doors can open once stopped. The dot stops moving at ten metres either side, while the text continues to show the estimated distance.



## Nearby tracks

On Line 4 the orange arrow is your train. A light blue arrow marks a visible train moving or boarding on the opposite track at Bayview, Bessarion or Leslie. The nearby map uses the same train position and visibility as the cab view. Track spacing is enlarged for readability and narrows at the Sheppard–Yonge crossover. The full-line view keeps one route and a completion percentage. Tap the map or press M to switch views.



## Opposite track at Line 4 tunnel entrances

The opposite rails now continue for 160 m beyond the shared station and junction chambers. That distance covers a passing four-car train and its approach. The far tunnels use simpler lining and tie details, following the same estimated construction boundaries as the driven side. The single platform at Sheppard–Yonge stays clear.




## Eglinton running tunnels

The model follows the two tracks between the [Black Creek and Brentcliffe launch areas](https://news.ontario.ca/en/backgrounder/29212/eglinton-crosstown-light-rail-transit-line). It uses the [west contract’s 5.75 m internal diameter](https://kenaidanmurphy.com/kenaidan-eglinton-lrt) and an estimated 1.5 m ring pitch based on the [Allen Road drive](https://www.newswire.ca/news-releases/eglinton-crosstown-tbms-on-the-move-april-17-20-517446031.html). See the [Leaside to Laird track installation photo](https://assets.metrolinx.com/image/upload/v1661187041/Images/Metrolinx/leaside-laird-jan11-.jpg).

Station boxes, shafts, portals and places where mapped tracks run too close for separate bores retain rectangular sections. The transitions, fixtures, bore centre 2.05 m above the rail and 4.45 m contact wire height in the main tunnel are estimates. Both pantographs follow the change from 5.50 m at the surface. Light shows the lining as flat facets. Balanced adds ring joints. High adds more facets, highlights and lamp glow.


## Yorkdale skylight

The [architect's station description](https://www.arthurerickson.com/government-buildings/yorkdale-transit-station/5) distinguishes a 500 ft platform from a 600 ft semicircular skylight. [ReNew Canada on the recent restoration](https://www.renewcanada.net/saving-a-stunning-skylight/) describes wired glass set in aluminium and confirms 183 m. The [Toronto Society of Architects photos](https://torontosocietyofarchitects.ca/buildings/yorkdale-station/) show the transverse ribs, bright waiting area and darker window walls.

The platform remains 152 m long. The vault extends equally beyond the two ends. The overhang has no additional columns because the reference photos do not establish their locations. Glazing bar spacing is estimated. Its estimated 7.60 m crown follows from the island width and 4.55 m spring line above the rails. Light shows the open rib structure. Balanced adds transparent glass with reflections that change with the viewing angle. High adds a glint in direct sunlight.


