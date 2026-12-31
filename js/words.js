// What the words mean, in plain ones. The scores are described the way js/scores.js works them out, which is the way Dave's does.
import { $, esc, dialog } from './ui.js'
import { S } from './model.js'
export const WORDS = [
  ['Votes', [
    ['margin', 'Margin', 'How far ahead the winner finished, in points. D +5.2 means the Democrat\u2019s share was 5.2 points higher than the Republican\u2019s.'],
    ['shades', 'Safe, likely, lean, tilt', () => `How close a race was. Safe is ${S.margins.safe} points or more, likely is ${S.margins.likely}, lean is ${S.margins.lean}, and tilt is anything closer. You can change them in Settings, under Results.`],
    ['two', 'Two-party vote', 'Only the votes for Democrats and Republicans. Dave\u2019s uses it for all of its scores, and so does WarPig.'],
    ['blend', 'Blend, or composite', 'The average of several statewide elections, so that one unusual race doesn\u2019t decide how a precinct looks.'],
    ['est', 'Estimate, for 2026', 'Where a precinct\u2019s own count from November 2026 isn\u2019t out, or its lines have changed since 2020, WarPig works one out. The precinct starts with the way it leaned from 2018 to 2021. Then every precinct in its county moves by the same amount, until together they match the county\u2019s real 2026 result. For the House, they match the district\u2019s real result. Compared with real counts, one precinct\u2019s estimate is usually within 3 points of each party\u2019s share, and a whole congressional district\u2019s margin is usually within 1 point.'],
    ['fit', 'Fitted to 2020 precincts', 'WarPig draws with the precincts of the 2020 census, the way Dave\u2019s does. Some have changed since. Where one has, each new precinct\u2019s real count from November 2026 is shared among the old ones it covers, by where its adults live.'],
    ['pvi', 'PVI', 'The Partisan Voting Index. It says how much more Democratic or Republican a place votes for president than the whole country, over two elections. D+3 means three points more Democratic than the nation. Drawings use 2016 and 2020, as Dave\u2019s does.'],
    ['flip', 'Flip', 'A seat or state that changed parties since the election before.'],
    ['swing', 'Swing', 'How many points a place moved, and toward whom. A uniform swing moves every place by the same amount, to see what a better or worse year would do.'],
    ['ev', 'Electoral votes', 'Each state has as many as it has members of the House and Senate together, and DC has three. It takes 270 of 538 to win.'],
    ['tip', 'Tipping point', 'Put the states in order, from the winner\u2019s best to the worst. The tipping point is the one that takes the winner over the line.'],
    ['large', 'At-large', 'A seat that a whole state votes for. Early on, some states chose every member of the House that way, which was called a general ticket.'],
    ['floterial', 'Floterial district', 'A district laid over two or more others. Each of those is too big for the seats it has, so together they share one more. New Hampshire\u2019s House has dozens of them.'],
    ['special', 'Special election', 'A vote to fill a seat that came open before its term was over.'],
  ]],
  ['People and places', [
    ['precinct', 'Precinct', 'The area that votes at one polling place. The census calls it a voting district, or VTD. Dave\u2019s and WarPig use the 2020 ones, so a few have changed since.'],
    ['block', 'Census block', 'The smallest area the census counts. In a city it\u2019s often one city block. Laws draw district lines by blocks.'],
    ['ideal', 'Ideal population', 'The state\u2019s people divided by its number of districts. Every district aims for it.'],
    ['off', 'Deviation', 'How far a district is from ideal. The range is the gap between the largest and the smallest. Districts for Congress have to be as equal as practicable, and state legislatures generally get up to 10%.'],
    ['vap', 'Voting-age population (VAP)', 'Everyone 18 or older in the 2020 census, citizen or not.'],
    ['cvap', 'Citizen voting-age population (CVAP)', 'Citizens 18 or older. The census doesn\u2019t ask about citizenship, so these are the Census Bureau\u2019s survey estimates. They can be rough for a single precinct.'],
    ['adjusted', 'Adjusted population', 'Some states count people in prison at their home address when they draw districts. For those states, WarPig uses the adjusted counts, as Dave\u2019s does.'],
    ['apportion', 'Reapportionment and redistricting', 'After each census, reapportionment decides how many House seats each state has. Redistricting then draws the lines.'],
  ]],
  ['Lines', [
    ['contig', 'Contiguous', 'In one piece. You could walk from any part of the district to any other without leaving it. Water and bridges can count as a link.'],
    ['hole', 'Hole', 'A district completely surrounded by another one.'],
    ['split', 'Split', 'A county, city or precinct that ends up in more than one district.'],
    ['gerry', 'Gerrymander', 'A map drawn to favor a party, a group or a person. It\u2019s named after Elbridge Gerry, who signed a salamander-shaped Massachusetts district into law in 1812.'],
    ['pack', 'Packing', 'Crowding one side\u2019s voters into a few districts it wins by a mile, so they matter less everywhere else.'],
    ['crack', 'Cracking', 'Spreading one side\u2019s voters over many districts, so they fall just short in each.'],
    ['coi', 'Community of interest', 'People with something in common that a district could speak for, such as a neighborhood, an industry or a culture. Many states ask mapmakers to keep them together.'],
    ['vra', 'Voting Rights Act, Section 2', 'The federal law against maps that leave voters of a racial or language group with less of a chance than others to elect who they want.'],
    ['nest', 'Nesting', 'Building each state senate district out of whole house districts.'],
  ]],
  ['Shape', [
    ['compact', 'Compactness', 'How tidy a district\u2019s shape is. There are many ways to measure it. Dave\u2019s and WarPig use the two below.'],
    ['reock', 'Reock', 'The district\u2019s area divided by the area of the smallest circle that fits around it. A circle scores 1. Long, thin districts score low.'],
    ['polsby', 'Polsby\u2013Popper', 'The district\u2019s area compared with a circle that has a border of the same length. Wiggly borders score low, and so do coasts and rivers.'],
  ]],
  ['The five ratings', [
    ['proportionality', 'Proportionality', 'Do seats match votes? Likely seats are compared with the statewide vote, with room for the bonus a winner usually gets. A map that\u2019s 20 points off scores 0, and so does one that gives most seats to the party with clearly fewer votes.'],
    ['competitiveness', 'Competitiveness', 'How many districts could go either way. If none could, that\u2019s 0. Three out of four or more is 100.'],
    ['minority', 'Minority representation', 'How many districts give each minority group a good chance to elect who it wants, next to its share of the state. It\u2019s a rule of thumb, not a legal test.'],
    ['compactness', 'Compactness rating', 'Half from Reock and half from Polsby\u2013Popper, averaged over the districts. An average Reock of 0.25 scores 0 and 0.50 scores 100. For Polsby\u2013Popper it\u2019s 0.10 and 0.50.'],
    ['splitting', 'Splitting', 'Are counties kept whole in districts, and districts in counties? Splitting a county in half hurts more than cutting off a corner. Only a map with no splits at all gets 100.'],
  ]],
  ['Who a map favors', [
    ['curve', 'Seats\u2013votes curve', 'The share of seats a party would win at any share of the votes, if the whole state moved together.'],
    ['rank', 'Rank\u2013votes graph', 'Every district in order, from the least Democratic to the most. A jump in the middle is a sign of packing.'],
    ['likely', 'Likely seats', 'Each district\u2019s chances, added up. A district at 50% counts as half a seat, 52% as about 0.7, and 55% as about 0.9.'],
    ['egap', 'Efficiency gap', 'The difference between the votes each party wastes. A vote is wasted if it went to a loser, or if the winner didn\u2019t need it. This is Dave\u2019s shortcut, which gives every district the same turnout: twice the vote share above 50%, minus the seat share above 50%.'],
    ['egap2', 'Efficiency gap, counted votes', 'The same idea, with the wasted votes in every district counted one by one.'],
    ['mm', 'Mean\u2013median', 'The statewide vote share minus the share in the middle district. If the middle district is far from the average, one party\u2019s voters are packed together.'],
    ['decl', 'Declination', 'On the rank\u2013votes graph, draw a line from the average Democratic win to the point at 50%, then on to the average Republican win. An even map makes one straight line. The declination is how far it bends, in degrees.'],
    ['sbias', 'Seats bias', 'With exactly half the votes, how far from half the seats a party would be.'],
    ['vbias', 'Votes bias', 'How much more than half the votes a party needs to win half the seats.'],
    ['gbias', 'Geometric seats bias', 'The gap between the two parties\u2019 curves at the state\u2019s real vote, instead of at a tie.'],
    ['sym', 'Global symmetry', 'All of the area between the two parties\u2019 curves. At 0, the map would treat both parties alike at every share of the vote.'],
    ['prop', 'Proportional', 'The share of votes minus the share of seats.'],
    ['tbias', 'Turnout bias', 'The statewide vote share minus the average district\u2019s. It moves away from 0 when one party\u2019s districts have many more voters.'],
    ['lop', 'Lopsided outcomes', 'Compares how big each party\u2019s wins are. A party that wins its seats by far more than it needs has been packed.'],
    ['gamma', 'Gamma', 'The seats you\u2019d expect from the votes, given how quickly this map responds to them, minus the seats it gives.'],
  ]],
  ['How a map reacts', [
    ['resp', 'Responsiveness', 'How many points of seats change hands for each point of votes, close to the state\u2019s real vote. At 1, seats move in step with votes. Higher means more seats in play.'],
    ['bonus', 'Winner\u2019s bonus', 'Seats above half, divided by votes above half. At 2, a party with 55% of the votes gets about 60% of the seats.'],
    ['inverse', 'Minimal inverse', 'One divided by the responsiveness, less what\u2019s normal for the state. 0 is good. A high number means hardly any seat can change.'],
    ['rd', 'Responsive districts', 'How many districts could change hands, added up from how close each one is.'],
    ['comp', 'Competitive districts', 'Districts where each party gets between 45% and 55% of the two-party vote.'],
    ['rpv', 'Racially polarized voting', 'When groups of voters prefer different candidates. The graph fits a straight line through every precinct to estimate how a group voted. Courts ask for stronger evidence than this.'],
  ]],
  ['The land', [
    ['relief', 'Shaded relief', 'Mountains drawn with light and shadow, as if the sun shone from the northwest.'],
    ['contour', 'Contour line', 'A line where every point is the same height. Lines close together mean a steep slope.'],
    ['ridge', 'Ridgeline', 'The crest of a mountain, where water runs off to either side. Many county and state lines follow one.'],
  ]],
]
const ALL = new Map(WORDS.flatMap(([, l]) => l.map(w => [w[0], w]))), say1 = w => typeof w[2] === 'function' ? w[2]() : w[2]
export function explain(k) { const w = ALL.get(k); if (!w) return glossary(); const d = dialog(`<h2>${w[1]}</h2><p class="mean">${esc(say1(w))}</p><div class="row"><button class="go1" data-x>Close</button><button id="more">Glossary</button></div>`); d.querySelector('#more').onclick = () => glossary(k) }
export function glossary(at) {
  const d = dialog(`<h2>Glossary</h2><input type="search" id="wq" placeholder="Find a word" aria-label="Find a word" autocomplete="off"><div class="words">${WORDS.map(([t, l]) => `<section><h3>${t}</h3><dl>${l.map(w => `<div data-k="${w[0]}"><dt>${w[1]}</dt><dd>${esc(say1(w))}</dd></div>`).join('')}</dl></section>`).join('')}<p class="dim none" hidden>No word like that here.</p></div><div class="row"><button data-x>Close</button></div>`)
  const q = d.querySelector('#wq'); q.oninput = () => { const s = q.value.trim().toLowerCase(); let any = false; for (const g of d.querySelectorAll('.words section')) { let n = 0; for (const e of g.querySelectorAll('[data-k]')) { const hit = !s || e.textContent.toLowerCase().includes(s); e.hidden = !hit; n += hit } g.hidden = !n; any ||= n > 0 } d.querySelector('.none').hidden = any }
  const e = at && d.querySelector(`[data-k="${at}"]`); if (e) { e.classList.add('here'); e.scrollIntoView({ block: 'center' }) } else if (matchMedia('(hover: hover)').matches) q.focus()
}
