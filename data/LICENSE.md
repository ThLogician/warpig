# About the data

## `units/`

These files are adapted from **vtd_data** version 08 by Dave's Redistricting (https://github.com/dra2020/vtd_data), licensed under Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). **These adapted files carry the same license.** They are not for sale.

What was changed: shapes, people, votes from 2008 to 2021, borders and neighbors were packed into one file per state. DC comes from version 07 and Puerto Rico from version 06. In Puerto Rico's file, the New Progressive Party is in the first column of each vote and the Popular Democratic Party in the second, the other way around from the original. Votes from 2022 to 2024 are kept apart, in `recent/`, and votes from 2026 in `new/`. Added: which district each precinct falls in on real maps, which city or town it belongs to, and the height and slope of its land.

Dave's credits these sources: the 2020 Census, the Voting and Election Science Team (VEST), Redistricting Data Hub, Steve Gerontakis with John Mifflin (2008), and Ryne Rohla/Decision Desk HQ (2012).

## `recent/`

These files hold votes from 2022 to 2024, for the same precincts. **This data was obtained from the Redistricting Data Hub** (https://redistrictingdatahub.org), by way of Dave's Redistricting's vtd_data. **They are not under the license above.** The Redistricting Data Hub's own terms apply to them (https://redistrictingdatahub.org/terms-and-conditions/):

- For noncommercial and nonpartisan use only. Not for sale.
- Not for gerrymandering, meaning drawing lines to help or hurt a party, a candidate or a group.
- Anyone who gets these files has to agree to the same terms. WarPig asks each person once, before it loads any of them. The votes are stored locked, and the words of that agreement are the key, so they don't open for anyone who hasn't agreed.
- Anything made with them has to credit the source: "This map was created using data from the Redistricting Data Hub." or "This analysis was conducted using data from the Redistricting Data Hub."

What was changed: each state's votes were packed into one file, in the same order as the precincts in `units/`, then compressed and locked. No number was altered.

## `new/`

These files hold votes from November 3, 2026, for the same precincts, in all fifty states. Some are real counts and the rest are estimates. In each file, `g` marks the estimates, and `real` says what share of the votes are counts. Virginia and North Carolina have no estimates. There, `g` marks precincts whose lines have changed since 2020, and `fit` is their share of the votes. `est` lists a race that a state's file left out. The app says which is which. The votes are fitted to the precincts in `units/`, so **these files carry the same license as `units/`, CC BY-SA 4.0.**

**Where the counts come from.** Idaho, Louisiana, New Mexico, South Carolina and Vermont come from the **MIT Election Data and Science Lab** (https://github.com/MEDSL/2026-elections-official, December 10, 2026). Alabama, Arizona, Florida, Indiana, Kansas, Kentucky, Maryland, Michigan, Minnesota, Mississippi, Missouri, New Jersey, Oklahoma, Pennsylvania, South Dakota, Texas, Washington and Wyoming come from **OpenElections** (https://github.com/openelections, as of December 25, 2026). Both gather what state and county election offices publish. Not every county in these states is in yet.

Five more come straight from the state, by way of **Tenjin25's precinct maps** (https://github.com/Tenjin25). Virginia's are the Department of Elections' final results of December 7, 2026, with its own precinct lines from January 2026 (VAPrecinctMap, MIT License). North Carolina's are the State Board of Elections' counts sorted by home precinct, shared among census blocks (NCPrecinctMap, Apache License 2.0). Georgia's, Ohio's and Tennessee's are their offices' final precinct files. The notices for the first two are in `new/NOTICES.txt`.

**What was changed.** In Virginia, each 2026 precinct was laid over the 2020 ones, census block by census block. One that covers the same ground, or at least 95% of the same adults, passes on its count as it is. Any other is shared among the old precincts it covers, by the adults living in each part and by how each part has voted. North Carolina's blocks were added up to the 2020 precincts. A few votes there sit in the next county, where the county line has moved. Everywhere else, a precinct has its own count when a 2026 precinct has the same name or number, about the size expected, and votes about as its county's own swing says it should. In each county, a way of matching names or numbers was used only if nearly all the pairs it made passed that test. Many places drew new precincts after the 2020 census and kept the old names. Where a place's precincts no longer cast about the same shares of its votes as they did in 2020, their counts were set aside, because they may be about different ground. Early and mailed votes that a county reports in one lump are shared among its precincts, each party's by its other votes there. Every other precinct shares the votes left over in its county, and is marked as an estimate.

**How the estimates are made.** They start from two open sets of results: this app's county results for Senate and governor, and its House results by district (see `votes/` below). Each precinct keeps the lean it had from 2018 to 2021 in `units/`, and every precinct in the county moves by the same amount until together they match the county's real 2026 result. For the House, the same is done again by district. Votes from 2022 to 2024 aren't used, because their owner's terms don't allow it. Alaska's estimates go by state House district, and Connecticut's by planning region, because that's how the results are reported.

**How close they come.** Where there are real counts to compare, 53,601 precincts of 100 votes or more, half of the estimates are within 2 points of each party's share, and 90% are within 5. In the 75 congressional districts with the most real counts, the margin is within 1 point in all but four, and the worst miss was 3.6.

**What was left out.** Races where one of the top two wasn't a Democrat or a Republican: the Senate in Idaho, Montana, Nebraska and South Dakota, governor in Rhode Island and Wyoming, and Alaska's House seat. Tennessee's file has no governor's race, so that one is an estimate. It follows how each precinct voted for the Senate, moved to each county's real result. House districts where only one party ran keep the votes as they were cast. In Louisiana's 5th and 6th districts these are November's votes, not the December runoff's.

## `blocks/`, `shapes/` and `cuts/`

These hold the 2020 Census's 8,174,955 blocks, DC's and Puerto Rico's included, and precincts put back together from them. The block shapes, counts and place names come from the US Census Bureau (TIGER/Line 2020, the P.L. 94-171 redistricting file and the Block Assignment Files). The blocks are grouped into the precincts in `units/`, and where a state counts people in prison at home, each block's people are fitted to that precinct's adjusted total. Because of that, **these files carry the same license as `units/`, CC BY-SA 4.0.** Shapes are simplified by about two meters. `cuts/` repeats just the precincts each real map splits, so those maps open quickly.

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

## State legislatures: `votes/U*.json`, `votes/L*.json` and `leg/`

`U` is a state's upper chamber and `L` its lower one. `leg/` holds the districts each election was held on, and `leg/i.json` says which file goes with which year. `leg/flat/` holds the same districts laid flat for the national map, and `leg/all.json` is a bundle of them for offline use. Because some rows come from Wikipedia, these results are shared under CC BY-SA 4.0, like the tables they come from.

| What | Source |
| --- | --- |
| Results to 2022 | Carl Klarner, *State Legislative Election Returns, 1967-2022*, Harvard Dataverse (CC0), by way of zwolk46/vote |
| 2023 and 2025 | State election offices, by way of zwolk46/vote |
| 2024 | MIT Election Data and Science Lab, by way of zwolk46/vote. Where its file leaves districts out, the tables of Wikipedia's articles on that election (CC BY-SA 4.0), by way of 903124/Open-Source-Election |
| November 2026 | MIT Election Data and Science Lab (MEDSL/2026-elections-official), OpenElections, Wikipedia's articles (CC BY-SA 4.0), and the states' own counts as of November 6 by way of Push's US 2026 general election results (CC0). Illinois: irockwell/Illinois-2026-General-Election, from its counties' counts. Massachusetts: winners as MultiState and Wikipedia list them. Winners in states that had already seated their new members: Open States (openstates/people, CC0) |
| Districts | US Census Bureau, TIGER/Line and cartographic boundary files, 2000 to 2026 |
| Virginia's House districts of 2019 and 2021 | The court's plan, block by block, from the state's own file by way of erikalopresti/virginia-voting-precincts |
| North Carolina's districts of 2020 | Drawn from the text of Session Laws 2019-219 and 2019-220 |
| Mississippi's Senate districts of 2019 | Drawn from Joint Resolution 202 of 2019 |

What was changed: everything was put in one format, party lines were added together, names were given back their capitals and spaces, and stray write-ins were counted together. Winners in November 2026 were checked against each state's seated members where those were listed. A seat that wasn't up shows whoever won it last, so vacancies, appointments and changes of party in between aren't there. Alabama's Senate in 2026 is on 2022's lines, because the Census Bureau hasn't published the two districts a federal court redrew. No file of the lines was found for 2000 in Arkansas, California, Florida, Hawaii, Kentucky, Maine, Minnesota, Montana, Texas and New Hampshire's House, or for 2002 in Arizona, Georgia, Maine, Montana, North Carolina, New Hampshire, Rhode Island's Senate, and Massachusetts's and South Carolina's Houses.

## `cty/` and `past/`

`cty/` holds each state's counties as they were in each period, adapted from the Newberry Library's *Atlas of Historical County Boundaries* (John H. Long, editor) and, for recent years, the US Census Bureau. `past/` holds the congressional districts of the 1st to 94th Congresses, adapted from Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis (https://cdmaps.polisci.ucla.edu). Shapes are simplified, and small gaps between neighbors were closed.

## `more/` and `tribal.json`

`more/` holds schooling and household income for each precinct: adults 25 and over, how many have a bachelor's degree or more, and households in 16 income bands. They come from the US Census Bureau's American Community Survey, 2020 to 2024 five-year estimates, tables B15003 and B19001 by block group. Each block took its share of its block group by population, and the precincts add up their blocks, so these are estimates of estimates. They can be rough for a single precinct. `tribal.json` holds reservations, trust lands, Alaska Native village areas and other tribal areas in the 2020 census, from the US Census Bureau, simplified. Both are public domain.

## Everything else

| File | Source |
| --- | --- |
| `votes/H1976.json` to `votes/H2024.json` | MIT Election Data and Science Lab, *U.S. House 1976–2024*, version 15 (https://doi.org/10.7910/DVN/IG0UN2), CC0, with corrections (below) |
| `lines/2026.json` | US Census Bureau, TIGER/Line 2026, 120th Congress: the nine states that voted on new lines in 2026 |
| The rest of `lines/` | Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis, *Digital Boundary Definitions of United States Congressional Districts, 1789–2012*, and updates. https://cdmaps.polisci.ucla.edu |
| `flat/` | The 435 districts of 2024 and of 2026 from `lines/`, laid flat for the national map |
| `official/` | US Census Bureau, Block Equivalency Files for the 118th, 119th and 120th Congresses and for state legislatures |
| `people/` | US Census Bureau: 2020 population of every county, city, town and census-designated place. Counties are added up from `units/`, so they match it |
| `states.json`, `us.json`, `counties.json`, `seats.json`, `towns.json` | US Census Bureau |
| `looks/` | WarPig's own pictures of its map looks, on Virginia's districts |
| `roads/` | US Census Bureau, TIGER/Line 2025, primary and secondary roads. Stretches with several names were joined, and shapes are simplified by about four meters |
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
