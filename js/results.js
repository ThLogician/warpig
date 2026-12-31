// Election results for every office: what's on screen, how it's counted and colored, and his own changes to it. No page code in here.
import { S, STATES, duo, SHADE, TOSS, TIE, OFF, group, dayOf, load, keep, cmpWas, charts } from './model.js'
import { LEG, FROM, legs, known, shape, place } from './legs.js'
export const OFFICE = { P: 'President', S: 'Senate', G: 'Governor', H: 'House', U: 'State Senate', L: 'State House' }, ORDER = ['P', 'S', 'G', 'H', 'U', 'L'], CYCLE = ['P', 'S', 'G', 'U', 'L', 'H']   // the order in the menu, and the one T steps through: from the House to President, as always
export const byDistrict = k => k === 'H' || LEG(k), kin = k => byDistrict(k) ? k : 'S'   // kin: offices that can be set against each other
const each = (a, b, by) => Array.from({ length: Math.floor((b - a) / by) + 1 }, (_, i) => a + i * by)
const ALL = { P: each(1788, 2024, 4), H: each(1788, 2026, 2), G: each(1914, 2026, 1).filter(y => y !== 1957 && y !== 1961), S: [...each(1914, 2026, 2), 1923, 1933, 1937, 1941, 1949, 1957, 1961, 1975, 1983, 1991, 1993, 2013, 2017].sort((a, b) => a - b), U: each(FROM, 2026, 1), L: each(FROM, 2026, 1) }
// The years on the slider. Elections between the even years can be left out, as in JacksonJude's Off Cycle Elections
export const yearsOf = (k = S.k) => (k === 'S' || k === 'G') && !S.set.cycle ? ALL[k].filter(y => y % 2 === 0) : ALL[k]
export const last = k => ALL[k].at(-1), prior = (k, y) => ALL[k][ALL[k].indexOf(y) - (LEG(k) ? 2 : 1)], nearest = (k, y) => { const l = yearsOf(k); return l.findLast(x => x <= y) ?? l[0] }
export const congress = y => (y - 1786) / 2
export const PLACES = { ...STATES, DC: STATES.DC }; Object.defineProperty(PLACES, 'PR', { value: STATES.PR })
// Land that was part of another state at the time votes with it: Maine with Massachusetts, West Virginia with Virginia
export const within = (st, y) => st === 'WV' && y < 1863 ? 'VA' : st === 'ME' && y < 1820 ? 'MA' : st === 'KY' && y < 1792 ? 'VA' : st

// ---- parties: name, its people, and the color its five shades are made from ----
export const PARTY = {
  D: ['Democratic', 'Democrats'], R: ['Republican', 'Republicans'], F: ['Federalist', 'Federalists', '#b0581e'], AF: ['Anti-Federalist', 'Anti-Federalists', '#1f7a4d'], DR: ['Democratic-Republican', 'Democratic-Republicans', '#1f7a4d'], NR: ['National Republican', 'National Republicans', '#b8741a'], W: ['Whig', 'Whigs', '#a48b16'],
  DRJ: ['Jackson', 'Jackson\u2019s supporters', '#1f5fa8'], DRA: ['Adams', 'Adams\u2019s supporters', '#b8741a'], DRC: ['Crawford', 'Crawford\u2019s supporters', '#1f7a4d'], DRK: ['Clay', 'Clay\u2019s supporters', '#7d3c98'], AM: ['Anti-Masonic', 'Anti-Masons', '#7d3c98'], NU: ['Nullifier', 'Nullifiers', '#0e7c86'],
  KN: ['American (Know Nothing)', 'Know Nothings', '#7a4fb0'], OP: ['Opposition', 'Opposition members', '#a48b16'], CU: ['Constitutional Union', 'Constitutional Unionists', '#87891d'], SD: ['Southern Democratic', 'Southern Democrats', '#2a7f86'], UN: ['Unionist', 'Unionists', '#8e6c2a'], FS: ['Free Soil', 'Free Soilers', '#2f8f5b'], LB: ['Liberty', 'Liberty Party members', '#2f8f5b'],
  LR: ['Liberal Republican', 'Liberal Republicans', '#c2571a'], CV: ['Conservative', 'Conservatives', '#3d78a8'], RJ: ['Readjuster', 'Readjusters', '#3c8d5a'], GB: ['Greenback', 'Greenbackers', '#2e8b3d'], PO: ['Populist', 'Populists', '#2f8f3e'], SV: ['Silver Republican', 'Silver Republicans', '#77848f'], PG: ['Progressive', 'Progressives', '#2e9e62'], SO: ['Socialist', 'Socialists', '#b03a78'],
  PB: ['Prohibition', 'Prohibitionists', '#7d5ba6'], FL: ['Farmer-Labor', 'Farmer-Laborites', '#5a9a2f'], AB: ['American Labor', 'American Laborites', '#c2571a'], LO: ['Law and Order', 'Law and Order members', '#8e6c2a'], SR: ['States\u2019 Rights', 'States\u2019 Rights Democrats', '#c58a12'], AI: ['American Independent', 'American Independents', '#c46a12'], RF: ['Reform', 'Reform members', '#6a4fb3'],
  L: ['Libertarian', 'Libertarians', '#b99a14'], G: ['Green', 'Greens', '#3b9b3b'], WF: ['Working Families', 'Working Families members', '#7a4fb0'], CNY: ['Conservative', 'Conservatives', '#a8481f'], CP: ['Constitution', 'Constitution Party members', '#8e6c2a'], NP: ['Nonpartisan', 'Nonpartisan', '#5f7f8c'], I: ['Independent', 'Independents', '#3f8f7b'], U: ['Unpledged', 'Unpledged electors', '#8c7a3a'], O: ['Other', 'Others', '#6c6e74'],
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('') }
export const five = c => [mix(c, '#000000', .48), c, mix(c, '#ffffff', .3), mix(c, '#ffffff', .55), mix(mix(c, '#ffffff', .5), '#a9a9ad', .5)]
export const FIRST = { D: [...SHADE.D], R: [...SHADE.R] }, made = new Map()
// Five shades for a party: his own if he picked them, then the party's, or gray
export function tones(p) {
  if (S.tones[p]) return S.tones[p]; if (SHADE[p]) return SHADE[p]; const own = S.chart?.p?.[p]?.c ?? PARTY[p]?.[2] ?? PARTY.O[2]; if (!made.has(own)) made.set(own, five(own)); return made.get(own)
}
export function dye() { for (const p of ['D', 'R']) SHADE[p].splice(0, 5, ...(S.tones[p] ?? FIRST[p])) }   // drawings and precincts use the same two
// The name on a button, where a long one wouldn't fit. For president it's the candidate, if the party ran only one
const SHORT = { KN: 'American', CU: 'Const. Union', SD: 'S. Democratic', DR: 'Dem.-Rep.', NR: 'Nat. Rep.', AI: 'Am. Ind.', LR: 'Lib. Rep.', SV: 'Silver Rep.', AB: 'Am. Labor', LO: 'Law and Order' }, faces = new Map()
export function label(p) {
  const { k, y, chart } = now(), own = chart?.n?.[p]; if (own) return own; if (k === 'P' && !S.cmp && F['P' + y]) { if (!faces.has(y)) { const m = {}; for (const [s, l] of Object.entries(F['P' + y])) if (s !== '_') for (const r of l) for (const c of r[2]) if (c[3] || r[2].indexOf(c) < 1) (m[c[2]] ??= {})[c[1]] = (m[c[2]][c[1]] ?? 0) + 1; faces.set(y, m) } const l = Object.entries(faces.get(y)[p] ?? {}).sort((a, b) => b[1] - a[1]); if (l.length === 1 && p !== 'O' && p !== 'U') return l[0][0] } return chart?.p?.[p]?.n ?? SHORT[p] ?? party(p)
}
export const party = (p, form = 0) => S.chart?.p?.[p]?.n ?? (S.draw?.st === 'PR' ? duo[p]?.[1 + form] : null) ?? PARTY[p]?.[form] ?? p
export const leadOf = (w, a) => !w || a === 0 ? 'Tossup' : `${w === 'D' || w === 'R' ? w : party(w)} +${a.toFixed(1)}`
// Who stands where on the ring: Democrats and their forerunners from the left, Republicans and theirs from the right, everyone else between
const SIDE = 'D DR DRJ AF SD NU FS LB PO GB PG WF FL AB SO G I NP U O PB LO RJ L SR AI RF CP SV LR UN CU KN AM OP CV DRK DRC W DRA NR F CNY R'.split(' ')
export const rank = p => { const i = SIDE.indexOf(p); return i < 0 ? 17.5 : i }

// ---- files: one small one for each office and year ----
const F = {}, coming = new Map(), stale = new Map()
export const got1 = k => !!F[k] && (!LEG(k[0]) || known()), file = (k, y) => F[k + y]
export const need = (...ks) => Promise.all([...new Set(ks)].filter(k => k && ALL[k[0]]?.includes(+k.slice(1)) && !F[k]).map(k => { if (!coming.has(k)) coming.set(k, load(`data/votes/${k}.json`).then(j => { F[k] = j }).finally(() => coming.delete(k))); return coming.get(k) }).concat(ks.some(k => k && LEG(k[0])) && !known() ? legs() : []))
// A map of results: one election as it happened, or one he changed, which starts from an election. As text: H2024, or # and the map's id
export const now = () => S.src === 'mine' && S.chart ? { k: S.chart.k, y: S.chart.y, chart: S.chart } : { k: S.k, y: S.year }
const other = () => !S.cmp ? null : S.cmp[0] === '#' ? S.cmpc && { k: S.cmpc.k, y: S.cmpc.y, chart: S.cmpc } : { k: S.cmp[0], y: +S.cmp.slice(1) }
export const against = other, tag = r => r.chart ? '#' + r.chart.id : r.k + r.y, title = (r, short) => r.chart ? r.chart.name : short && r.k === S.k ? String(r.y) : `${OFFICE[r.k]} ${r.y}`
export const wanted = () => [now(), other()].filter(Boolean).flatMap(r => LEG(r.k) ? [r.k + r.y] : [r.k + r.y, r.k + prior(r.k, r.y)]).filter(k => !k.endsWith('undefined'))

// ---- races ----
// st, d (0: the whole state), k office, n seats, c candidates with the winner first, total votes, w the winner's party, m points ahead, only: nobody close to compare with
// For a legislature, d is the seat and the district together (see legs.js)
export const id = (st, d, k = 'H') => LEG(k) ? `${st}-${d}` : k === 'H' ? `${st}-${d || 'AL'}` : !d ? st : k === 'P' ? `${st}-${d}` : `${st}-S`
const cache = new Map(), tagOf = how => Object.fromEntries((how ?? '').split(';').filter(Boolean).map(t => { const i = t.indexOf('|'); return i < 0 ? [t, true] : [t.slice(0, i), t.slice(i + 1)] }))
export function past(k, y, st) {
  const f = F[k + y]; if (!f) return []; const key = `${k}${y}${st}${S.set.two}${S.set.ballot}`; if (!cache.has(key)) { if (cache.size > 6000) cache.clear(); cache.set(key, (f[st] ?? []).map(r => race(k, y, st, r))) } return cache.get(key)
}
function race(k, y, st, [d, total, c0, how, x]) {
  const t = tagOf(how), n = byDistrict(k) ? x ?? 1 : 1; let c = c0.filter((q, i) => q[3] || i < n || k === 'P' && x?.some(e => e[0] === i)); if (S.set.ballot && (t.i || t.b) && n === 1) c = [[c[0][0], c[0][1], t.i ? 'I' : t.b, c[0][3]], ...c.slice(1)]
  const w = c[0][2], r = c[n], pair = n === 1 && S.set.two === 'two' && r && r[2] !== w && /^[DR]$/.test(r[2]) && /^[DR]$/.test(w) ? c.reduce((s, q) => s + (q[2] === w || q[2] === r[2] ? q[3] : 0), 0) : 0
  const m = r && total && r[3] ? Math.max(.001, (c[n - 1][3] - r[3]) / ((pair || total) / n) * 100) : null, wins = n > 1 ? c.slice(0, n).map(q => q[2]) : null, most = wins ? wins.reduce((a, p) => wins.filter(q => q === p).length > wins.filter(q => q === a).length ? p : a, w) : w
  const even = !!wins && LEG(k) && wins.some(p => p !== most && wins.filter(q => q === p).length === wins.filter(q => q === most).length)   // a district whose seats are split evenly
  return { st, d, k, y, n, total, c, t, w: most, wins, even, m, only: m === null ? most : null, who: c[0][1], full: c[0][0], pair, ev: k === 'P' ? x : null, sp: !!t.s }
}
const HOW = { r: 'Decided in a runoff', f: 'Final count, after ranked-choice rounds', p: 'Settled before November, under Louisiana\u2019s open primary', leg: 'The state legislature chose the electors, so no popular vote was held', none: 'No electors were chosen here', out: 'This state didn\u2019t vote', n: 'WarPig\u2019s sources don\u2019t have the vote counts', q: 'Only shares of the vote are on record', z: 'Only for the last weeks of the old term', l: 'New district lines since the last election here' }
const day = d => { const [y, m, n] = d.split('-').map(Number); return new Date(y, m - 1, n).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) }
export const longDay = day
export function how(r) {   // a line or two about how it was decided, when it wasn't simply November's count
  if (r.mine && !r.edited) return `From your map \u201C${r.mine.name}\u201D${r.name && r.name !== String(r.d) ? `, district ${r.name}` : ''}`
  const t = r.t ?? {}, o = []; if (r.edited) return ''; if (t.s) o.push(t.d ? `Special election, ${day(t.d)}` : 'Special election'); if (t.r) o.push(HOW.r + (t.r !== true ? `. ${t.r}` : '')); if (t.m) o.push(t.m); if (t[1]) o.push(`First choices, before the ranked-choice rounds. Final: ${t[1]}`); for (const k of ['z', 'f', 'p', 'leg', 'none', 'out', 'n', 'q']) if (t[k]) o.push(HOW[k]); if (t.e) o.push(`An early count, as of ${day(t.e)}`)
  if (t.i && !S.set.ballot) o.push(`Ran as an independent and sat with the ${party(r.w, 1)}`); if (t.b && !S.set.ballot) o.push(`On the ballot: ${party(t.b)}`); if (r.n > 1) o.push(`Chose ${r.n} members together`); if (!r.total && !t.n && !t.leg && !t.none && !t.out && byDistrict(r.k)) o.push('Unopposed, so no vote was held'); if (t.l && !r.mine) o.push(HOW.l); return o.join('. ')
}
// The nine states that voted on new lines in 2026. Missouri's new map was blocked and Virginia's was voided, so both kept their old ones.
export const REDREW = 'AL CA FL LA NC OH TN TX UT'.split(' ')
// One of his changes, put over the real race. A number is a lead: above 0 for Democrats. Or { w, m } for another party, { c } for every candidate's share, 'off' for nobody
function changed(r, e) {
  if (e === 'off') return { ...r, off: true, w: null, m: 0, only: null, wins: null, edited: true }
  if (typeof e === 'number') return { ...r, w: e > 0 ? 'D' : e < 0 ? 'R' : null, m: Math.abs(e), only: null, wins: null, edited: true, bare: true }
  if (e.c && LEG(r.k) && r.n > 1) {   // several seats in one race: the first few candidates win them
    const c = e.c.map(([n, p, v]) => [n, n, p, v]).sort((a, b) => b[3] - a[3]), wins = c.slice(0, r.n).map(q => q[2]), last = c[r.n], many = p => wins.filter(q => q === p).length, w = wins.reduce((a, p) => many(p) > many(a) ? p : a, wins[0]), m = last ? (c[r.n - 1][3] - last[3]) * r.n : 100
    return { ...r, c, total: 100, base: r.total, share: true, w, wins, even: wins.some(p => p !== w && many(p) === many(w)), m, only: null, who: c[0][1], full: c[0][0], edited: true, pair: 0 }
  }
  if (e.c) { const c = e.c.map(([n, p, v]) => [n, n, p, v]).sort((a, b) => b[3] - a[3]), m = c.length > 1 ? c[0][3] - c[1][3] : 100; return { ...r, c, total: 100, base: r.total, share: true, w: m > 0 ? c[0][2] : null, m, only: null, wins: null, who: c[0][1], full: c[0][0], edited: true, pair: 0 } }
  return { ...r, w: e.m ? e.w : null, m: e.m, only: null, wins: null, edited: true, bare: true }
}
// His own district maps, standing in for a state: each map's id, and what atlas.js worked out about it
export const drawn = new Map(), mapOf = (st, ref = now()) => { const i = ref.chart?.m?.[st]; return i ? drawn.get(i) : undefined }
const fromMap = (ref, st, q) => { const by = ref.chart.v ?? '20_PRES', key = `${by}${S.set.two}`; q.races ??= {}; return q.races[key] ??= (q.v[by] ?? Object.values(q.v)[0]).map(([D, R, all], i) => { const w = D === R ? null : D > R ? 'D' : 'R', two = D + R, t = S.set.two === 'two' ? two : Math.max(all, two), c = [['Democratic', 'Democratic', 'D', D], ['Republican', 'Republican', 'R', R]].sort((a, b) => b[3] - a[3]); return { st, d: i + 1, k: 'H', y: ref.y, n: q.seats?.[i] ?? 1, total: Math.max(all, two), c, t: {}, w, wins: null, m: two ? Math.abs(D - R) / t * 100 : 0, only: null, who: c[0][1], full: c[0][0], pair: S.set.two === 'two' ? two : 0, ev: null, sp: false, mine: q, name: q.names[i + 1] } }) }
export const plain = (ref, st) => { const q = mapOf(st, ref), l = q ? fromMap(ref, st, q) : ref.chart?.o && ref.chart.m ? [] : past(ref.k, ref.y, st); if (!ref.chart) return l; const e = ref.chart.e, done = l.map(r => { const v = e[id(st, r.d, r.k)]; return v === undefined ? r : changed(r, v) }); for (const [i, v] of Object.entries(ref.chart.x ?? {})) if (i.slice(0, 2) === st && !l.length) done.push(changed({ st, d: 0, k: ref.k, y: ref.y, n: 1, total: 0, c: [], t: {} }, v)); return done }
const sharesOf = r => { if (r.only) return { [r.only]: 100 }; if (r.bare) return r.w ? { [r.w]: (100 + r.m) / 2, [r.w === 'D' ? 'R' : 'D']: (100 - r.m) / 2 } : { D: 50, R: 50 }; const o = {}, t = r.pair || r.total; for (const q of r.c) if (!r.pair || q[2] === 'D' || q[2] === 'R') o[q[2]] = (o[q[2]] ?? 0) + q[3] / t * 100; return o }
export { sharesOf }
// How far a race moved between two maps, and toward whom
export function moved(r, o) {
  if (!o || r.off || o.off || !r.w && !r.edited || !o.w && !o.edited) return { ...r, m: 0, w: null, only: null, wins: null, diff: true, was: o ?? null }
  const a = sharesOf(r), b = sharesOf(o); let x, w; if ('D' in a && 'R' in a || 'D' in b && 'R' in b || /^[DR]$/.test(r.w) && /^[DR]$/.test(o.w)) { x = (a.D ?? 0) - (a.R ?? 0) - (b.D ?? 0) + (b.R ?? 0); w = x > 0 ? 'D' : 'R' }
  else { const d = [...new Set([...Object.keys(a), ...Object.keys(b)])].map(p => [p, (a[p] ?? 0) - (b[p] ?? 0)]).sort((p, q) => q[1] - p[1]); x = d[0][1] - d.at(-1)[1]; w = d[0][0] }
  return { ...r, m: Math.abs(x), w: Math.abs(x) < .005 ? null : w, only: null, wins: null, diff: true, was: o }
}
export const pairOf = (l, r) => l.find(x => x.d === r.d) ?? (l.length === 1 && r.d === 0 ? l[0] : undefined)
export function races(st) {
  const a = now(), l = plain(a, st), b = other(); if (b) { const o = plain(b, st); return l.map(r => moved(r, pairOf(o, r))) }
  return l.map(r => ({ ...r, flip: !r.off && !!r.w && flipped(r, l) }))
}
function flipped(r, l) {   // did this seat change parties?
  if (r.mine) return false; if (LEG(r.k)) { const was = r.t.w?.split(','), is = r.wins ?? [r.w], many = (a, p) => a.filter(q => q === p).length; return !!was && is.some(p => many(is, p) > many(was, p)) }   // build.py says who held the seat before, if the lines stayed about the same
  const { k, y, st } = r, p = prior(k, y); if (!p) return false; if (k === 'H') { const o = past(k, p, st), was = o.length === l.length && o.find(x => x.d === r.d); return !!was && was.n === r.n && was.w !== r.w }
  if (k === 'P') { const o = past(k, p, st).find(x => x.d === r.d); return !!o?.w && o.w !== r.w } if (k === 'G') { const w = past(k, p, st).at(-1)?.w ?? held(st, p, k)[0]?.w; return !!w && w !== r.w }
  const then = [...past(k, p, st).map(x => x.w), ...held(st, p, k).map(x => x.w)], stay = held(st, y, k).map(x => x.w); for (const w of stay) { const i = then.indexOf(w); if (i >= 0) then.splice(i, 1) } if (l.length > 1) return !then.includes(r.w); return then.length > 0 && !then.includes(r.w)
}
// Senators, governors and state legislators who weren't up that year. For a legislature, each entry is a year, a party, and the districts and names
const sat = new Map()
export function held(st, y = now().y, k = now().k) {
  const h = F[k + y]?._?.held?.[st]; if (h && LEG(k)) { const i = k + y + st; if (!sat.has(i)) { if (sat.size > 400) sat.clear(); sat.set(i, h.flatMap(([since, p, ...l]) => l.filter((_, i) => i % 2).map((n, i) => ({ st, d: l[i * 2], k, y, n: 1, w: p, only: p, who: n, full: n, c: [], m: null, held: true, since, t: {} })))) } return sat.get(i) }
  return h ? h.map(([p, n]) => ({ st, d: 0, k, y, n: 1, w: p, only: p, who: n, full: n, c: [], m: null, held: true, t: {} })) : []
}
export const fill = r => r.off || !r.w && !r.edited && !r.diff ? OFF : r.even && !r.diff ? TIE : !r.w || r.m === 0 ? TOSS : r.only ? tones(r.only)[0] : tones(r.w)[group(r.m)]

// ---- counting ----
// Electoral votes as each state voted, or as they were cast
export const evOf = r => (r.ev ?? []).reduce((s, e) => s + e[1], 0)
export function winners(r) {   // [[party, how many], ...]
  if (r.off || r.t?.z) return []; if (r.k === 'P') { const n = evOf(r); if (r.diff || S.set.ev !== 'cast' || r.edited) return [[r.w ?? 'T', n]]; const o = {}; for (const [i, v] of r.ev ?? []) { const p = r.c[i]?.[2] ?? 'O'; o[p] = (o[p] ?? 0) + v } return Object.entries(o) }
  if (r.wins && !r.diff) { const o = {}; for (const p of r.wins) o[p] = (o[p] ?? 0) + 1; return Object.entries(o) } return [[r.w ?? 'T', r.n]]
}
export function seats(st, all) { const o = { D: 0, R: 0, T: 0 }; for (const r of all ? races(st).concat(held(st)) : races(st)) for (const [p, n] of winners(r)) o[p] = (o[p] ?? 0) + n; return o }   // all: whoever wasn't up, too
export const top2 = o => Object.entries(o).filter(([p, n]) => p !== 'T' && n).sort((a, b) => b[1] - a[1] || rank(a[0]) - rank(b[0]))
// Everything in one district of a legislature: the races there, and whoever wasn't up
export const here = (st, d) => { const g = shape(d); return { l: races(st).filter(r => shape(r.d) === g), h: S.cmp ? [] : held(st).filter(r => r.d && shape(r.d) === g) } }
// Those races as one, for the color of the district's shape. If they went different ways, it's the color of a tie
export function together(l) {
  l = l.some(r => !r.t?.z) ? l.filter(r => !r.t?.z) : l; if (l.length < 2) return l[0]; const on = l.filter(r => !r.off), a = on[0]; if (!a) return l[0]; const flip = on.some(r => r.flip)
  if (on.every(r => (r.w === 'D' || r.w === 'R' || !r.w) && r.diff)) { const s = on.reduce((n, r) => n + (r.w === 'R' ? -r.m : r.w ? r.m : 0), 0) / on.length; return { ...a, w: Math.abs(s) < .005 ? null : s > 0 ? 'D' : 'R', m: Math.abs(s) } }
  return on.every(r => r.w === a.w && !r.even) ? { ...a, m: on.reduce((n, r) => n + (r.m ?? 100), 0) / on.length, only: on.every(r => r.only) ? a.only : null, flip } : { ...a, even: true, flip }
}
export const called = r => LEG(r.k) ? place(r.st, r.k, r.d) : id(r.st, r.d, r.k)   // what a race is called in a list
export const main = st => { const l = races(st); return l.find(r => !r.sp) ?? l[0] }
export function stateFill(st) {
  const { k, y } = now(); st = within(st, y); if (LEG(k)) { const all = S.set.heldLeg && !S.cmp, c = seats(st, all), t = top2(c), [a, b] = t; if (!t.length) return c.T ? TOSS : OFF; return b && a[1] === b[1] ? TIE : tones(a[0])[group((a[1] / (a[1] + (b?.[1] ?? 0)) * 100 - 50) * .9001)] }
  if (k !== 'H') { const r = main(st); if (r) return fill(r); const h = S.set.heldMap && !S.cmp ? held(st) : []; return !h.length ? OFF : h.every(x => x.w === h[0].w) ? tones(h[0].w)[0] : TIE }
  const l = races(st), t = top2(seats(st)); if (!l.length) return OFF; if (!t.length) return TOSS; const [a, b] = t; if (b && a[1] === b[1]) return TIE; return tones(a[0])[group((a[1] / (a[1] + (b?.[1] ?? 0)) * 100 - 50) * .9001)]
}
// Every race that counts toward the totals. In the Senate and for governors, whoever wasn't up counts too
export const everyone = (sts = Object.keys(PLACES)) => { const l = sts.flatMap(races), { k } = now(); if (LEG(k)) return S.set.heldPie && !S.cmp ? l.concat(sts.flatMap(s => held(s))) : l; return (k === 'S' || k === 'G') && S.set.heldPie && !S.cmp ? l.concat(sts.flatMap(s => held(s).slice(0, k === 'S' ? Math.max(0, 2 - l.filter(r => r.st === s).length) : l.some(r => r.st === s) ? 0 : 1))) : l }
export function tally(list) {   // { by: { D: [held, safe, likely, lean, tilt], ... }, T: no leader, all }
  const o = { by: {}, T: 0, all: 0 }; for (const r of list) for (const [p, n] of winners(r)) { o.all += n; if (p === 'T' || r.diff && r.m < .01) { o.T += n; continue } (o.by[p] ??= [0, 0, 0, 0, 0])[r.only ? 0 : group(r.m)] += n } return o
}
export const slice = (list, p, g) => list.filter(r => winners(r).some(([q]) => q === p) && (g === null || (p === 'T' ? true : (r.only ? 0 : group(r.m)) === g))).sort((a, b) => (a.m ?? 999) - (b.m ?? 999))
export function popular(list) {   // votes for each party, and how many races have none on record
  const o = { by: {}, total: 0, none: 0 }, add = (p, n) => { o.by[p] = (o.by[p] ?? 0) + n; o.total += n }; for (const r of list) {
    if (r.held || r.k === 'P' && r.d || r.off) continue; const all = r.base ?? r.total; if (r.t?.q || r.t?.n || !all) { o.none++; continue }
    if (!r.edited) for (const c of r.c) add(c[2], c[3]); else if (r.share) for (const c of r.c) add(c[2], c[3] / 100 * all)   // on his own map, the same number of people vote
    else { const D = r.w === 'D' || r.w === 'R' || !r.w, rest = D ? r.c.filter(c => c[2] !== 'D' && c[2] !== 'R') : [], two = all - rest.reduce((n, c) => n + c[3], 0), won = Math.min(two, (two + r.m / 100 * all) / 2); for (const c of rest) add(c[2], c[3]); add(r.w ?? 'D', won); add(r.w === 'D' ? 'R' : r.w === 'R' ? 'D' : r.w ? r.c.find(c => c[2] !== r.w)?.[2] ?? 'O' : 'R', two - won) }
  } return o
}
export function tipping() {   // the lead in the race that takes the winner over the line
  const l = everyone().filter(r => r.w), t = tally(l), [w] = Object.entries(t.by).map(([p, a]) => [p, a.reduce((x, y) => x + y, 0)]).sort((a, b) => b[1] - a[1])[0] ?? []; if (!w) return null; const mine = l.filter(r => r.w === w).sort((a, b) => (a.m ?? 1e3) - (b.m ?? 1e3)); let n = mine.reduce((s, r) => s + winners(r).reduce((a, [p, v]) => a + (p === w ? v : 0), 0), 0); const need = Math.floor(l.reduce((s, r) => s + winners(r).reduce((a, x) => a + x[1], 0), 0) / 2) + 1
  if (n < need) return null; for (const r of mine) { n -= winners(r)[0][1]; if (n < need) return { w, m: r.m ?? 100, r } } return null
}
export const swing = () => { const v = popular(everyone().filter(r => !r.held)), [a, b] = Object.entries(v.by).sort((x, y) => y[1] - x[1]); return a && b ? { w: a[0], m: (a[1] - b[1]) / v.total * 100 } : null }

// ---- his own maps: every change can be undone, and saves itself ----
let told; export const lost = e => { console.warn(e); if (!told) { told = 1; dispatchEvent(new CustomEvent('unsaved', { detail: e })) } }
let saving; export const store = () => { const c = S.chart; if (!c) return; c.updated = Date.now(); clearTimeout(saving); saving = setTimeout(() => { saving = 0; charts.put(c).catch(lost) }, 350); keep() }
export const forget = () => { clearTimeout(saving); saving = 0 }   // before deleting the map on screen, so it isn't saved again
export const flush = () => { if (!saving) return; clearTimeout(saving); saving = 0; return S.chart ? charts.put(S.chart).catch(() => 0) : 0 }
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush() })
function step(o) { const c = S.chart; (c.u ??= []).push(o); if (c.u.length > (LEG(c.k) ? 20 : 80)) c.u.shift(); c.r = []; store() }
const lay = (c, o) => { const was = {}; for (const k in o) { was[k] = c.e[k]; o[k] === undefined || o[k] === null ? delete c.e[k] : c.e[k] = o[k] } return was }, back1 = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ?? null]))
export function put(o) { step(back1(lay(S.chart, o))) }
export function undo() { const c = S.chart, o = c?.u?.pop(); if (!o) return false; (c.r ??= []).push(back1(lay(c, o))); store(); return true }
export function redo() { const c = S.chart, o = c?.r?.pop(); if (!o) return false; c.u.push(back1(lay(c, o))); store(); return true }
const signed = r => r.w === 'R' ? -(r.m ?? 100) : r.m ?? 100, two = r => !r.w || r.w === 'D' || r.w === 'R'
export function shift(points, p, sts) {   // toward one party, everywhere he's looking
  const o = {}; for (const st of sts) for (const r of plain(now(), st)) {
    if (r.off) continue; const k = id(st, r.d, r.k); if (r.share) { const c = r.c.map(q => [q[1], q[2], q[3]]), me = c.find(q => q[1] === p); if (!me) continue; const by = Math.max(-me[2], Math.min(100 - me[2], points / 2)), rest = 100 - me[2]; for (const q of c) q[2] = Math.max(0, Math.round((q === me ? q[2] + by : q[2] - by * (rest ? q[2] / rest : 0)) * 1e3) / 1e3); o[k] = { c }; continue }
    if ((p === 'D' || p === 'R') && two(r)) { const m = (r.w ? signed(r) : 0) + (p === 'D' ? points : -points); o[k] = Math.max(-100, Math.min(100, Math.abs(m) < 1e-9 ? 0 : m)); continue }
    const rest = r.c.filter(q => q[2] !== p).sort((a, b) => b[3] - a[3])[0]; if (r.w === p) { const m = (r.m ?? 100) + points; o[k] = m >= 0 ? { w: p, m: Math.min(100, m) } : { w: rest?.[2] ?? 'O', m: -m } } else if (r.c[1]?.[2] === p) { const m = (r.m ?? 100) - points; o[k] = m >= 0 ? { w: r.w, m: Math.min(100, m) } : { w: p, m: Math.min(100, -m) } }
  } if (Object.keys(o).length) put(o)
}
const fresh = () => Math.random().toString(36).slice(2, 10)
export async function start(ref = now(), name) {   // a new map, from whatever is on screen
  const all = await charts.all().catch(() => []), base = name ?? (ref.chart ? `${ref.chart.name} copy` : `My ${ref.y} ${OFFICE[ref.k]} map`); let n = base; for (let i = 2; all.some(c => c.name === n); i++) n = `${base} ${i}`; const t = Date.now()
  const c = { id: fresh(), name: n.slice(0, 60), k: ref.k, y: ref.y, e: { ...(ref.chart?.e ?? {}) }, ...(ref.chart?.p ? { p: structuredClone(ref.chart.p) } : {}), ...(ref.chart?.n ? { n: { ...ref.chart.n } } : {}), ...(ref.chart?.m ? { m: { ...ref.chart.m }, v: ref.chart.v, ...(ref.chart.o ? { o: 1 } : {}) } : {}), created: t, updated: t }; await charts.put(c).catch(() => 0); show(c); return c
}
export function show(c) { flush(); S.chart = c; S.mine = c?.id ?? null; S.src = c ? 'mine' : 'past'; if (c) { S.k = c.k; S.year = c.y; S.cmp = null } keep() }
// A results map from a file, a link or another tab: keep what makes sense, or nothing
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi, word = (v, n) => typeof v === 'string' && v.length <= n, isParty = p => typeof p === 'string' && /^[A-Z][A-Z0-9]{0,4}$/.test(p)
const good = v => v === 'off' || num(v, -100, 100) || v && typeof v === 'object' && (Array.isArray(v.c) ? v.c.length > 0 && v.c.length <= 24 && v.c.every(q => Array.isArray(q) && word(q[0], 60) && isParty(q[1]) && num(q[2], 0, 100)) : isParty(v.w) && num(v.m, 0, 100))
export function tidyChart(c) {
  if (!c || !ALL[c.k]?.includes(c.y) || typeof c.e !== 'object') return null; const e = Object.fromEntries(Object.entries(c.e ?? {}).filter(([k, v]) => (LEG(c.k) ? /^[A-Z]{2}-\d{1,5}$/ : /^[A-Z]{2}(-(\d{1,2}|AL|S))?$/).test(k) && PLACES[k.slice(0, 2)] && good(v)).slice(0, LEG(c.k) ? 9000 : 900)), t = v => num(v, 1, 9e15) ? v : Date.now()
  const m = c.k === 'H' && c.m && typeof c.m === 'object' ? Object.fromEntries(Object.entries(c.m).filter(([s, i]) => STATES[s] && typeof i === 'string' && /^[\w-]{1,40}$/.test(i))) : null, more = m ? { m, v: ['20_PRES', '16_PRES', '16-20_COMP', '08_PRES'].includes(c.v) ? c.v : '20_PRES', ...(c.o ? { o: 1 } : {}) } : {}
  const p = Object.fromEntries(Object.entries(c.p ?? {}).filter(([k, v]) => isParty(k) && word(v?.n, 40) && /^#[0-9a-f]{6}$/i.test(v.c)).slice(0, 12)), n = Object.fromEntries(Object.entries(c.n ?? {}).filter(([k, v]) => isParty(k) && word(v, 40)))
  return { id: typeof c.id === 'string' && /^[\w-]{1,40}$/.test(c.id) ? c.id : fresh(), name: String(c.name ?? 'My results map').slice(0, 60), k: c.k, y: c.y, e, ...more, ...(Object.keys(p).length ? { p } : {}), ...(Object.keys(n).length ? { n } : {}), created: t(c.created), updated: t(c.updated) }
}
// The files on screen, and his own district maps if he's put some together
export const prepare = async () => { await need(...wanted()); for (const r of [now(), other()]) if (r?.chart?.m && Object.entries(r.chart.m).some(([, i]) => !drawn.has(i))) await (await import('./atlas.js')).gather(r.chart) }
export const whole = () => wanted().every(got1) && [now(), other()].every(r => !r?.chart?.m || Object.values(r.chart.m).every(i => drawn.has(i)))
// ---- the start: his map, if that's what he was looking at, and the elections on screen ----
dye()
export const ready = (async () => {
  const before = cmpWas()
  if (!OFFICE[S.k]) S.k = 'H'; if (!ALL[S.k].includes(S.year)) S.year = S.want = last(S.k)   // a saved year that never had this race
  if (S.old) { const c = tidyChart({ name: 'My results map', k: 'H', y: S.old.y, e: S.old.e }); S.old = null; if (c && Object.keys(c.e).length) { await charts.put(c).catch(() => 0); S.mine = c.id; if (S.src === 'mine') { S.chart = c; S.k = c.k; S.year = c.y } keep() } }
  else if (S.src === 'mine') { const c = S.mine && await charts.one(S.mine).catch(() => null); if (c) { S.chart = c; S.k = c.k; S.year = c.y } }
  if (S.src === 'mine' && !S.chart) S.src = 'past'; S.cmp ??= before; if (S.cmp?.[0] === '#') { S.cmpc = await charts.one(S.cmp.slice(1)).catch(() => null) ?? null; if (!S.cmpc) S.cmp = null } await need(...wanted())
})()
