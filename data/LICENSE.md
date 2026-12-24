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

## `votes/H2026.json`

House results for November 3, 2026, adapted from **Early Returns** (https://earlyreturns.vikramrai.com, formerly polling2026), licensed under Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). **This file carries the same license.** Early Returns built its table from Wikipedia's state pages (by Wikipedia contributors, CC BY-SA 4.0) and from state election offices (public records). This copy is from December 23, 2026. Louisiana's runoff counts weren't marked final by then, so a few totals may still change slightly.

What was changed: candidates' party lines were added together, write-ins were left out, and only candidates with at least 1% are listed after the top two. Every race was compared with a second count, and 206 of them, in 22 states, with the state's own files. Where they disagreed, the state's number is used: Alabama 1 and 5, Florida 5, Illinois 7, Louisiana 5 and 6 (the December runoff), Massachusetts 2, New York 5, South Carolina 4, and Wisconsin 7. A few names were respelled.

## `votes/`: President, Senate, governor, counties, and the House before 1976

These files are adapted from several open collections, most of them gathered by **zachzc3/politics** (https://github.com/zachzc3/politics). Parts of them are under Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), so **these files carry that license.**

| Part | Source |
| --- | --- |
| County returns for President, Senate and governor (`c/`) | Carlos Algara and Sharif Amlani, *Partisanship and Nationalization in American Elections* (CC0), and MIT Election Data and Science Lab (CC0) |
| President before 1868 | Mapping Early American Elections (CC BY 4.0), A New Nation Votes, and Wikipedia (CC BY-SA 4.0) |
| House, 1788 to 1974 | Bernard Tamas (CC0), Mapping Early American Elections (CC BY 4.0), A New Nation Votes, and Wikipedia (CC BY-SA 4.0) |
| Smaller parties, and statewide totals since 1998 | FiveThirtyEight, *election-results* (CC BY 4.0), MIT, and Wikipedia |
| Senate races in odd years, House special elections and 2026 | Early Returns (https://earlyreturns.vikramrai.com, CC BY-SA 4.0), and FiveThirtyEight |
| Full names, parties and dates of service | unitedstates/congress-legislators (CC0) |

What was changed: everything was put in one format by state, seat and year, and candidates' party lines were added together. Full names were added, slips were fixed, and seat totals were compared with each Congress's known party totals. Before 1840, many races survive only as shares of the vote or as the winner's name, and the app says so. Older county returns are often incomplete, so they don't always add up to the state's total.

## `cty/` and `past/`

`cty/` holds each state's counties as they were in each period, adapted from the Newberry Library's *Atlas of Historical County Boundaries* (John H. Long, editor) and, for recent years, the US Census Bureau. `past/` holds the congressional districts of the 1st to 94th Congresses, adapted from Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis (https://cdmaps.polisci.ucla.edu). Shapes are simplified, and small gaps between neighbors were closed.

## Everything else

| File | Source |
| --- | --- |
| `votes/H1976.json` to `votes/H2024.json` | MIT Election Data and Science Lab, *U.S. House 1976–2024*, version 15 (https://doi.org/10.7910/DVN/IG0UN2), CC0, with corrections (below) |
| `lines/2026.json` | US Census Bureau, TIGER/Line 2026, 120th Congress: the nine states that voted on new lines in 2026 |
| The rest of `lines/` | Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis, *Digital Boundary Definitions of United States Congressional Districts, 1789–2012*, and updates. https://cdmaps.polisci.ucla.edu |
| `official/` | US Census Bureau, Block Equivalency Files for the 118th, 119th and 120th Congresses and for state legislatures |
| `people/` | US Census Bureau: 2020 population of every county, city, town and census-designated place. Counties are added up from `units/`, so they match it |
| `states.json`, `counties.json`, `seats.json`, `towns.json` | US Census Bureau |
| `water/` | US Census Bureau, and Natural Earth for rivers outside Virginia |
| `relief.webp`, `terrain/` | Mapterhorn, from US Geological Survey and other open terrain. https://mapterhorn.com/attribution |

### Corrections to the results from 1976 to 2024

MIT's file has some slips. These were fixed after checking them against the Federal Election Commission's tables, state election offices or Wikipedia's list for that year:

- **Votes:** Maryland 2 in 1998 repeats the 1994 count. New York 21 in 2010 and Louisiana 5 in 2020 have a digit wrong. Maine 2 in 2018 is from before the final tally, and in 2022 it mixes two rounds. Wayne Norris's 1986 votes are filed under California 9 instead of 19.
- **Who got them:** Virginia 8 in 1978 has John Herrity's and Charles Coe's votes swapped. Virginia 2 in 2020 lists David Foster's votes under Scott Taylor's name. A few second party lines in Connecticut and New York are listed as people.
- **Runoffs:** Louisiana's December runoffs from 2006 to 2020 are mixed with the November round. Only the runoff is shown here.
- **Real candidates marked as write-ins** are kept when they won at least 5%, such as Jay Katzen in Virginia 9 in 2002.
- **Names and parties:** more than 140 misspelled names and six wrong party labels.
- **Independents who won** are counted with the party they sat with, and their cards say so: Bernie Sanders in Vermont from 1990 to 2004, Virgil Goode in Virginia 5 in 2000, Jo Ann Emerson in Missouri 8 in 1996 and Thomas Foglietta in Pennsylvania 1 in 1980.
