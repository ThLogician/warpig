# WarPig

For Donny

American elections since 1788 on real terrain, and district drawing for all 50 states, DC and Puerto Rico. It runs in a browser and installs like an app. Virginia is always ready without internet, and anywhere else is kept after the first look.

**Open it:** https://thlogician.github.io/warpig/

## What it does

- **Explore.** Every election for President and the House since 1788, for the Senate and governor since 1914, and for every state's own Senate and House since 2000. See them by state, by county and by district, on the counties and districts of that year. Play through the years, chart them, or compare any two. Up close, today's lines are exact to the census block. One tap shades every precinct by how it voted, from 2008 to November 2026.
- **Make your own results.** Copy any election, then give states away, type every candidate's share, or add a party. Keep as many as you like. Maps saved on JacksonJude's site open here, and yours can be saved as his files.
- **See the land.** Mountains at a tap, shaded over any map. A topographic map with elevation colors, contour lines, ridgelines and rivers. Satellite photos. A street map, day or night, with parks, places and buildings. Tilt any state into 3D and the buildings stand up with it, on every background, or fly over Virginia.
- **Draw.** Paint congressional, state senate, state house or any other districts by county, city, precinct or census block. All 8,174,955 blocks of the 2020 Census are here, so a precinct can be split, each part then paints like a precinct of its own, and real maps open exactly as the law draws them. It all works in 3D too: tap a building to paint the place it stands on. Start from today's map, a blank one, or the lines used in any election since 1976.
- **Trace another map.** Custom Layers puts a map over the one you're drawing, see-through, with its lines, fill, labels and landmarks. Open a file from Dave's, a shapefile, GeoJSON or KML, or choose one of your own maps, a real one, or the House lines of any election since 1976.
- **Color it any way.** Districts, precincts, counties or cities by lean, swing, turnout, race and ethnicity, education, income, density, height or slope. Labels, layer strengths and templates keep the look you like.
- **Compare.** Up to five maps at once: ratings, splits, land that changed hands and who moved.
- **See the whole country your way.** Pick one House map for each state and add up all 435 seats.
- **Check the rules.** What each of the 50 states asks of its districts, for Congress and both chambers, with links to the law. See how today's map does, or keep the checker open while you draw. It's a guide, not legal advice.
- **Count.** Turn on population numbers for counties, cities, precincts and census blocks, one by one or all together.
- **Measure.** People, votes, compactness, split counties, PVI, highest and lowest points, and the five ratings Dave's Redistricting publishes, worked out with its formulas.
- **Play.** A campaign across the country, starting in Virginia. Every state is a puzzle with twelve pieces, one for each challenge. Four pieces win its electoral votes and open the states next door, and 270 wins the election. There are 84 more challenges in fourteen packs, each with its own ribbon, plus medals, records, more than a hundred achievements and a new challenge every day. A computer won every one of them first, so none is impossible.
- **Dress it up.** Sixteen looks to earn, painted live over the map: watercolor, stained glass, marble and gold, a subway map and more.
- **And more.** Virginia's maps since 1789, a simulated election night, and what-if voting systems.

Two fingers move the map and one finger paints. The hand and brush buttons work too, and can be the only way if you prefer. Press `?` for the keyboard shortcuts.

Every choice is in Settings: a dark or light look, larger text, the opening screen, what the Details panel shows, which states to keep for offline use, and more.

## Your maps stay with you

There is no account and no tracking, and your maps never leave your own browser unless you share them. "Save Everything to a File" makes a backup. Precinct and block assignment files open here and in Dave's Redistricting, split precincts included. A file you open as a layer is read in the browser and goes nowhere else.

Three parts of the background come from other sites as you look around: streets and 3D buildings from OpenFreeMap, only while Streets or 3D is on, satellite photos from the US Geological Survey, only while Satellite is on, and terrain outside Virginia from Mapterhorn. If Mapterhorn doesn't answer, the same land comes from the Terrain Tiles on AWS instead. If the street service doesn't, main roads, rivers and towns that come with WarPig stand in for it.

## Run it yourself

It's plain HTML, CSS and JavaScript with no build step. Serve this folder with any web server, for example `python3 -m http.server`, and open the address it prints.

## Credits and licenses

WarPig isn't affiliated with any of these projects.

| What | From | License |
| --- | --- | --- |
| Ideas and layout | [JacksonJude's Election Map](https://map.jacksonjude.com) and [Dave's Redistricting](https://davesredistricting.org) | None of their code or art is used, except the scoring formulas below |
| Precinct shapes, people and votes (`data/units`) | [Dave's Redistricting, vtd_data](https://github.com/dra2020/vtd_data) version 08 (DC 07, Puerto Rico 06), with data from VEST, Redistricting Data Hub, Steve Gerontakis with John Mifflin (2008) and Ryne Rohla/Decision Desk HQ (2012) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See `data/LICENSE.md` |
| Votes from 2022 to 2024 (`data/recent`) | This data was obtained from the [Redistricting Data Hub](https://redistrictingdatahub.org), by way of Dave's vtd_data | [Its own terms](https://redistrictingdatahub.org/terms-and-conditions/): noncommercial, nonpartisan, not for gerrymandering, not for sale, and each person has to agree first. See `data/LICENSE.md` |
| November 2026 votes by precinct (`data/new`): real counts for every precinct in Virginia and North Carolina and for many in 26 more states, and estimates everywhere else that add up to the real results by county and by House district | State and county election offices, by way of [OpenElections](https://github.com/openelections), [MIT Election Data and Science Lab](https://github.com/MEDSL/2026-elections-official) and [Tenjin25's precinct maps](https://github.com/Tenjin25), with [Early Returns](https://earlyreturns.vikramrai.com) for the House, fitted to Dave's precincts | CC BY-SA 4.0, like the precincts. See `data/LICENSE.md` |
| Scoring formulas (`js/scores.js`) | [dra-analytics](https://github.com/dra2020/dra-analytics) | MIT |
| President, Senate, governor, county returns, and the House before 1976 (`data/votes`) | [zachzc3/politics](https://github.com/zachzc3/politics), which gathers Carlos Algara and Sharif Amlani, MIT Election Data and Science Lab, Bernard Tamas, Mapping Early American Elections, A New Nation Votes and Wikipedia. Also [FiveThirtyEight](https://github.com/fivethirtyeight/election-results), Early Returns and [congress-legislators](https://github.com/unitedstates/congress-legislators) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), because parts of it are. See `data/LICENSE.md` |
| House results, 1976 to 2024 (`data/votes`) | [MIT Election Data and Science Lab](https://doi.org/10.7910/DVN/IG0UN2), U.S. House 1976–2024, with slips corrected (see `data/LICENSE.md`) | CC0 |
| House results, 2026 (`data/votes/H2026.json`) | [Early Returns](https://earlyreturns.vikramrai.com) (formerly polling2026), from Wikipedia's state pages and state election offices, December 23, 2026 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Counties as they once were (`data/cty`) | [Newberry Library, Atlas of Historical County Boundaries](https://digital.newberry.org/ahcb/), and US Census Bureau | Free to use with credit |
| Past district lines (`data/past`, `data/lines`, `data/flat`) | Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis, [UCLA](https://cdmaps.polisci.ucla.edu) | Free to use with credit |
| District lines first used in 2026 (`data/lines/2026.json`) | US Census Bureau, 120th Congress | Public domain |
| Census blocks, and the precincts built from them (`data/blocks`, `data/shapes`, `data/cuts`) | US Census Bureau, grouped into Dave's precincts and fitted to its totals | CC BY-SA 4.0, like the precincts |
| Today's lines, block by block (`data/official`) | US Census Bureau block equivalency files | Public domain |
| 2020 Census, population by place (`data/people`), city limits, tribal lands, rivers and lakes, state and county shapes | US Census Bureau | Public domain |
| Education and income (`data/more`) | US Census Bureau, American Community Survey 2020–2024 | Public domain |
| Satellite photos | [USGS The National Map](https://www.usgs.gov/programs/national-geospatial-program/national-map) | Public domain |
| Streets and buildings | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [OpenMapTiles](https://openmaptiles.org) and [OpenFreeMap](https://openfreemap.org) | [ODbL](https://opendatacommons.org/licenses/odbl/) for the data, CC BY 4.0 for the tile design |
| Spare main roads (`data/roads`), used only if the street service is down or there's no internet | US Census Bureau, TIGER/Line 2025 | Public domain |
| Icons (`js/icons.js`) | [Lucide](https://lucide.dev) | ISC, with parts from Feather under MIT. See `lib/lucide-LICENSE.txt` |
| Place marks on the street map | [Maki](https://labs.mapbox.com/maki-icons/) | CC0 |
| What each state's law asks | [National Conference of State Legislatures](https://www.ncsl.org/elections-and-campaigns/2020-redistricting-criteria), [Loyola Law School](https://redistricting.lls.edu) and the laws themselves, checked December 2026 | Facts, in our own words |
| Rivers outside Virginia | [Natural Earth](https://www.naturalearthdata.com) | Public domain |
| Terrain | [Mapterhorn](https://mapterhorn.com/attribution), mostly US Geological Survey | See link |
| Spare terrain, used only if Mapterhorn is down | [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/), by Tilezen, from the US Geological Survey for the United States | [See link](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |
| Map engine | [MapLibre GL JS](https://maplibre.org) | BSD-3 |
| Projection and shapes (`lib/geo.js`) | d3-geo and topojson-client | ISC |
| Pictures on the medals (`js/art.json`) | [Game-icons.net](https://game-icons.net), by Lorc, Delapouite, Skoll, Sbed and Caro Asercion | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). See `lib/game-icons-LICENSE.txt` |
| Type | Cabin, Roboto on the street map, a trimmed Bree Serif renamed WarPig Head, and ten more for the map looks | SIL Open Font License. See `fonts/LICENSE.txt` |
