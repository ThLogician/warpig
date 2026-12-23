# WarPig

For Donny

House elections on real terrain, and district drawing for all 50 states. It runs in a browser, installs like an app, and works without internet.

**Open it:** https://thlogician.github.io/warpig/

## What it does

- **Explore.** Every US House election from 1976 to 2024, by state and by district, with margins, a seat chart, comparisons between years, and "what if" editing.
- **See the land.** Shaded relief everywhere. A topographic map with elevation colors, contour lines, ridgelines and rivers. Tilt any state into 3D, or fly over Virginia.
- **Draw.** Paint congressional, state senate, state house or any other districts by precinct, city or county. Start from today's map, a blank one, or the lines used in any election since 1976.
- **Measure.** People, votes, compactness, split counties, PVI, highest and lowest points, and the five ratings Dave's Redistricting publishes, worked out with its formulas.
- **Play.** Twelve challenges for every state and 24 more in four packs, with medals, records, achievements, a new challenge every day, and map styles to unlock. A computer found a winning map for every goal first, so none is impossible.
- **And more.** Virginia's maps since 1789, a rules checker, a simulated election night, and what-if voting systems.

Two fingers move the map and one finger paints. The hand and brush buttons work too, and can be the only way if you prefer.

## Your maps stay with you

There is no account, no tracking and no server. Maps are saved in your own browser. "Save Everything to a File" makes a backup, and Precinct Assignment files open here and in Dave's Redistricting.

## Run it yourself

It's plain HTML, CSS and JavaScript with no build step. Serve this folder with any web server, for example `python3 -m http.server`, and open the address it prints.

## Credits and licenses

WarPig isn't affiliated with any of these projects.

| What | From | License |
| --- | --- | --- |
| Ideas and layout | [JacksonJude's Election Map](https://map.jacksonjude.com) and [Dave's Redistricting](https://davesredistricting.org) | None of their code or art is used, except the scoring formulas below |
| Precinct shapes, people and votes (`data/units`) | [Dave's Redistricting, vtd_data](https://github.com/dra2020/vtd_data) version 08, with data from VEST, Redistricting Data Hub, Steve Gerontakis with John Mifflin (2008) and Ryne Rohla/Decision Desk HQ (2012) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See `data/LICENSE.md` |
| Scoring formulas (`js/scores.js`) | [dra-analytics](https://github.com/dra2020/dra-analytics) | MIT |
| House results | MIT Election Data and Science Lab | Open data |
| Past district lines | Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis, [UCLA](https://cdmaps.polisci.ucla.edu) | Free to use with credit |
| 2020 Census, new 2026 lines, legislature lines, city limits, rivers and lakes, state and county shapes | US Census Bureau | Public domain |
| Rivers outside Virginia | [Natural Earth](https://www.naturalearthdata.com) | Public domain |
| Terrain | [Mapterhorn](https://mapterhorn.com/attribution), mostly US Geological Survey | See link |
| Map engine | [MapLibre GL JS](https://maplibre.org) | BSD-3 |
| Projection and shapes (`lib/geo.js`) | d3-geo and topojson-client | ISC |
| Type | Cabin, and a trimmed Bree Serif renamed WarPig Head | SIL Open Font License |
