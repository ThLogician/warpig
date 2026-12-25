// Two more files to take away: every precinct's numbers, and every score on one sheet.
import { STATES, duo } from './model.js'
import { num, say, save } from './ui.js'
import * as dr from './draw.js'
import { voteName, voteSaid, recent, shares } from './plan.js'
import { milesOf } from './shade.js'
import { towns } from './rules.js'
import { CREDIT } from './hub.js'
import * as Score from './scores.js'
const GROUPS = ['White', 'Hispanic', 'Black', 'Asian', 'Native', 'Pacific'], q = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v ?? '', sheet = rows => rows.map(r => r.map(q).join()).join('\n') + '\n', file = s => dr.M.name.replace(/[\\/:*?"<>|]/g, '') + s
// People, votes and land for each precinct, with its district. Votes from 2022 to 2024 stay out: their owner's terms don't let them be passed around
export function precincts() {
  const { L, P } = dr, u = L.u, miles = milesOf(L), votes = Object.keys(u.votes).filter(k => !recent(k)), town = []; for (let i = 0; i < u.city.length; i += 2) town[u.city[i]] = u.cities[u.city[i + 1]]
  const per = (t, a) => a ? [[t, i => a[0][i]], ...GROUPS.map((g, j) => [`${t}: ${g}`, i => a[j + 1][i]])] : [], cols = [
    ['GEOID20', i => u.ids[i]], ['Precinct', i => u.names[i]], ['County', i => u.counties[u.county[i]]], ...(town.length ? [['City or town', i => town[i] ?? '']] : []), ['District', i => { const o = P.split.get(i); return o ? [...new Set(o.d)].map(k => k ? dr.title(k) : 'none').join(' and ') : P.d[i] ? dr.title(P.d[i]) : '' }], ['Split', i => P.split.has(i) ? 'yes' : ''],
    ...per(u.adjusted ? 'People, adjusted' : 'People', u.pop), ...(u.raw ? [['People, as counted', i => u.raw[i]]] : []), ...per('Voting age', u.vap), ...per('Citizens of voting age', u.cvap),
    ...votes.flatMap(k => [[duo.D[1], 0], [duo.R[1], 1], ['All votes', 2]].map(([t, j]) => [`${voteName(k)}: ${t}`, i => u.votes[k][j][i]])), ...(L.guess ?? L.moved ? [[L.moved ? '2026 votes are fitted to 2020 lines' : '2026 votes are an estimate', i => (L.moved ?? L.guess)[i] ? 'yes' : '']] : []),
    ['Square miles', i => miles[i].toFixed(3)], ...(u.land ? [['Lowest point, feet', 0], ['Highest point, feet', 1], ['Average height, feet', 2]].map(([t, j]) => [t, i => u.land[j][i]]) : []), ...(u.land ? [['Average slope, degrees', i => (u.land[3][i] / 10).toFixed(1)]] : []), ['Longitude', i => (u.xy[2 * i] / 1e4).toFixed(4)], ['Latitude', i => (u.xy[2 * i + 1] / 1e4).toFixed(4)],
  ]
  save(file(' precincts.csv'), sheet([cols.map(c => c[0]), ...Array.from({ length: L.n }, (_, i) => cols.map(c => c[1](i)))]), 'text/csv'); say(`${num(L.n)} precincts, ${cols.length} columns`)
}
// Everything in Statistics, Analyze and Advanced that describes the map as a whole
export function scores() {
  const { L, P, M, real } = dr, c = P.check(), s = P.scores(), w = P.statewide(), t = P.t.slice(1), sp = P.splits(), u = L.u, rows = [['Section', 'Measure', 'This map', 'Today\u2019s real map', 'Note']], add = (a, b, v, r = '', n = '') => rows.push([a, b, v ?? '', r ?? '', n]), pc = (v, d = 2) => v === undefined || !isFinite(v) ? '' : (v * 100).toFixed(d), side = v => v === undefined || !isFinite(v) || Math.abs(v) < 5e-5 ? '' : `favors ${duo[v > 0 ? 'R' : 'D'][2]}`
  add('Map', 'Name', M.name); add('Map', 'State', STATES[L.st]); add('Map', 'Districts', P.n); add('Map', 'Votes used', voteSaid(L, P.vote)); if (P.shift) add('Map', 'Votes shifted by', P.shift, '', `points toward ${duo.D[2]}, or toward ${duo.R[2]} below zero`); add('Map', 'Saved', new Date().toLocaleString()); add('Map', `${duo.D[1]} share of the vote, %`, pc(w.v))
  add('Requirements', 'Precincts without a district', c.loose.length); add('Requirements', 'Districts in pieces', c.broken.length, '', c.broken.map(x => dr.title(x[0])).join(', ')); add('Requirements', 'Districts inside another', c.holes.length, '', c.holes.map(dr.title).join(', ')); add('Requirements', 'Population range, %', pc(c.range), '', `needs ${pc(dr.limit())} or less`)
  add('Splits', 'Counties split', sp.n, '', `in ${sp.pieces} pieces`); if (u.cities.length) add('Splits', 'Cities and towns split', towns(P).n); add('Splits', 'Precincts split', P.split.size)
  for (const [k, n] of Object.entries(dr.NAMES)) add('Ratings, 0 to 100', n, s?.[k], real?.scores?.[k])
  const mean = f => t.reduce((a, x) => a + f(x), 0) / t.length; add('Shape', 'Average Reock', mean(x => x.reock).toFixed(4)); add('Shape', 'Average Polsby\u2013Popper', mean(x => x.polsby).toFixed(4))
  if (t.every(x => x.dem + x.rep)) {
    const a = Score.partisan(w.v, t.map(x => x.dem / (x.dem + x.rep))), bias = [['Efficiency gap, %', a.efficiencyGap], ['Mean\u2013median, %', a.meanMedian], ['Seats bias, %', a.seatsBias], ['Votes bias, %', a.votesBias], ['Geometric seats bias, %', a.geometricBias], ['Global symmetry, %', a.symmetry], ['Proportional, %', a.proportional], ['Turnout bias, %', a.turnoutBias], ['Lopsided outcomes, %', a.lopsided], ['Gamma, %', a.gamma]]
    for (const [n, v] of bias) add('Who it favors', n, pc(v), '', side(v)); add('Who it favors', 'Declination, degrees', a.declination?.toFixed(2), '', side(a.declination))
    for (const [n, v] of [['Responsiveness', a.responsiveness], ['Winner\u2019s bonus', a.winnersBonus], ['Minimal inverse', a.minimalInverse], ['Responsive districts', a.responsiveDistricts], [`Likely ${duo.D[1]} seats`, a.likelySeats], ['Seats in proportion to votes', a.proportionalSeats], ['Competitive, 45% to 55%', a.competitiveCount]]) add('How it reacts', n, v === undefined || !isFinite(v) ? '' : +v.toFixed(3))
  }
  add('Seats', duo.D[1], t.filter(x => x.m > 0).length); add('Seats', duo.R[1], t.filter(x => x.m < 0).length)
  const m = Score.minority(shares(w.vap), t.map(x => shares(x.vap)))
  for (const [k, n] of [['minority', 'All minorities'], ['black', 'Black'], ['hispanic', 'Hispanic'], ['asian', 'Asian'], ['native', 'Native'], ['pacific', 'Pacific']]) { const r = m.table[k]; if (!r) continue; ['35 to 40%', '40 to 45%', '45 to 50%', '50 to 55%', '55 to 60%', 'over 60%'].forEach((b, i) => r.counts[i] && add('Districts by group, voting age', `${n}, ${b}`, r.counts[i])); add('Districts by group, voting age', `${n}, in proportion`, r.proportional) }
  for (let k = 0; k < u.counties.length; k++) { const l = P.t.map((x, i) => [i, x.counties?.[k] ?? 0]).filter(([i, n]) => i && n > 0); if (l.length > 1) add('Counties split', u.counties[k], l.length, '', l.sort((a, b) => b[1] - a[1]).map(([i, n]) => `${dr.title(i)}: ${num(n)} people`).join('; ')) }
  if (recent(P.vote)) add('Credit', CREDIT.data, ''); save(file(' scores.csv'), sheet(rows), 'text/csv'); say(`${rows.length - 1} rows`)
}
