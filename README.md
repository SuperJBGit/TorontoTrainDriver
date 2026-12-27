# Toronto Train Driver

Drive GO Transit, UP Express and TTC trains in a browser. The simulator uses Three.js to render Toronto’s rail corridors, stations and streets. Choose a route, drive manually or follow the automatic driver.

## Run locally

Install Node.js 22.12 or newer, then run the following commands in this folder.

```sh
npm ci
npm run dev
```

Open [localhost:5199](http://localhost:5199). To build a static copy, run `npm run build`. Vite writes the game to `dist/`.

This release includes the game source and prepared map data. The offline map processing tools and original survey files are outside this distribution.

## Routes

The TTC network includes Lines 1, 2, 4, 5 and 6. The table below covers the detailed regional services.

| id | line | runs to | train |
|---|---|---|---|
| `up` | UP Express | Pearson | 3-car diesel set |
| `lsw` | GO Lakeshore West | Hamilton GO Centre | locomotive + 10 BiLevels |
| `lwh` | GO Lakeshore West | West Harbour | locomotive + 10 BiLevels |
| `lni` | GO Lakeshore West | Niagara Falls | locomotive + 10 BiLevels |
| `lse` | GO Lakeshore East | Oshawa | locomotive + 10 BiLevels |
| `sto` | GO Stouffville | Old Elm | locomotive + 10 BiLevels |
| `kit` | GO Kitchener | Kitchener | locomotive + 10 BiLevels |
| `mil` | GO Milton | Milton | locomotive + 10 BiLevels |
| `bar` | GO Barrie | Allandale Waterfront | locomotive + 10 BiLevels |
| `rhi` | GO Richmond Hill | Bloomington | locomotive + 10 BiLevels |

The detailed Milton service runs about 51.8 km between Union and Milton, with nine stops including Kipling, Dixie, Cooksville, Erindale, Streetsville, Meadowvale and Lisgar. Lakeshore West runs 65.8 km to Hamilton GO Centre with twelve stops including Union. The West Harbour and Niagara Falls services share the Lakeshore West tracks through Aldershot. The Barrie line runs about 102.7 km to Allandale Waterfront, with 11 stops including Union. The Richmond Hill line runs about 47.5 km to Bloomington with seven stops. The full GO previews use approximate tracks, speeds and scenery.

### Lakeshore West destinations

Choose Hamilton GO Centre, West Harbour or Niagara Falls on the Lakeshore West service selector. West Harbour has 12 stops including Union, about 63.0 km between stop markers. Niagara Falls has 15 stops covering 131.8 km and serves West Harbour, Confederation and St. Catharines. Both new options use representative weekday trips. Holiday and weekend service can differ. Existing Hamilton saves retain their destination.

The Whirlpool Rapids Bridge carries the road below the railway. The bridge profile, eastern bank and continuation beyond the playable route are estimates. A fresh terrain bake can overwrite local corrections. Check both decks at the border and the road connections in Grimsby after rebuilding.

## Sources

See the [audio credits](AUDIO.md) and [subway design references](SUBWAY.md).

## Published vs estimated
Published: track alignment, speed limits, signal positions, platforms, level crossings (OpenStreetMap); building footprints and heights (City of Toronto); GO station times (April 2026 timetables; Kitchener from Table 31, 28 November 2026; Lakeshore West from Table 01, Milton from Table 21 and Barrie from Table 65, 19 December 2026); UP 25 / 28 min end to end; UP 90 mph and 3 x 570 kW; GO locomotive 4,000 hp and 93 mph.
Estimated: signal placements in long gaps on Milton and on Kitchener west of Georgetown, building heights outside Toronto, the grade of the Guelph slip road, ground and track elevation, train mass and braking, grip in rain and snow, UP intermediate station times, signal logic and other traffic, facades, station furniture, the raised platform section at Mount Dennis.

Map data (c) OpenStreetMap contributors, ODbL. Contains information licensed under the Open Government Licence - Toronto. Field crops use [Agriculture and Agri-Food Canada, Annual Crop Inventory 2024 (Ontario)](https://open.canada.ca/data/en/dataset/5489d54a-9925-44e3-a1a8-b26c1f64e811), licensed under the [Open Government Licence - Canada](https://open.canada.ca/en/open-government-licence-canada). Some field boundaries and all tree placements are estimates.
