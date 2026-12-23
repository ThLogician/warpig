# About the data

## `units/`

These files are adapted from **vtd_data** version 08 by Dave's Redistricting (https://github.com/dra2020/vtd_data), licensed under Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). **These adapted files carry the same license.** They are not for sale.

What was changed: shapes, people, votes from 2008 to 2021, borders and neighbors were packed into one file per state. Votes from 2022 on are kept apart, in `recent/`. Added: which district each precinct falls in on real maps, which city or town it belongs to, and the height and slope of its land.

Dave's credits these sources: the 2020 Census, the Voting and Election Science Team (VEST), Redistricting Data Hub, Steve Gerontakis with John Mifflin (2008), and Ryne Rohla/Decision Desk HQ (2012).

## `recent/`

These files hold votes from 2022 on, for the same precincts. **This data was obtained from the Redistricting Data Hub** (https://redistrictingdatahub.org), by way of Dave's Redistricting's vtd_data. **They are not under the license above.** The Redistricting Data Hub's own terms apply to them (https://redistrictingdatahub.org/terms-and-conditions/):

- For noncommercial and nonpartisan use only. Not for sale.
- Not for gerrymandering, meaning drawing lines to help or hurt a party, a candidate or a group.
- Anyone who gets these files has to agree to the same terms. WarPig asks each person once, before it loads any of them.
- Anything made with them has to credit the source: "This map was created using data from the Redistricting Data Hub." or "This analysis was conducted using data from the Redistricting Data Hub."

What was changed: each state's votes were packed into one file, in the same order as the precincts in `units/`. No number was altered.

## `blocks/`, `shapes/` and `cuts/`

These hold the 2020 Census's 8,126,956 blocks, and precincts put back together from them. The block shapes, counts and place names come from the US Census Bureau (TIGER/Line 2020, the P.L. 94-171 redistricting file and the Block Assignment Files). The blocks are grouped into the precincts in `units/`, and where a state counts people in prison at home, each block's people are fitted to that precinct's adjusted total. Because of that, **these files carry the same license as `units/`, CC BY-SA 4.0.** Shapes are simplified by about two meters. `cuts/` repeats just the precincts each real map splits, so those maps open quickly.

## Everything else

| File | Source |
| --- | --- |
| `house.json` | MIT Election Data and Science Lab, U.S. House 1976–2022, and 2024 precinct returns |
| `lines/` | Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis, *Digital Boundary Definitions of United States Congressional Districts, 1789–2012*, and updates. https://cdmaps.polisci.ucla.edu |
| `official/` | US Census Bureau, Block Equivalency Files for the 118th, 119th and 120th Congresses and for state legislatures |
| `people/` | US Census Bureau: 2020 population of every county, city, town and census-designated place. Counties are added up from `units/`, so they match it |
| `states.json`, `counties.json`, `seats.json`, `towns.json` | US Census Bureau |
| `water/` | US Census Bureau, and Natural Earth for rivers outside Virginia |
| `relief.webp`, `terrain/` | Mapterhorn, from US Geological Survey and other open terrain. https://mapterhorn.com/attribution |
