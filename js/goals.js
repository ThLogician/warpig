// The goals a challenge can set: how each one is measured, and how it reads. No screen code in here, so the tests use it too.
// Seats always come from the 2020 presidential vote and ratings from the 2016 to 2020 blend, whatever he is looking at.
import { Score, shares as groups } from './plan.js'
export const PRES = '20_PRES', MIX = '16-20_COMP', SEATS = ['win', 'either', 'close', 'seats', 'off', 'safe', 'packed', 'crack', 'dummy', 'bell', 'egap'], BLEND = ['beat', 'sum', 'prop', 'bias', 'cube']   // the goals that count seats, and the ones that use the blend
const total = a => a.reduce((x, y) => x + y, 0)
export const margins = (p, key, shift = 0) => { const v = p.L.u.votes[key], a = p.tally(v[0]), b = p.tally(v[1]); return Array.from(a.slice(1), (x, k) => x + b[k + 1] ? (x - b[k + 1]) / (x + b[k + 1]) * 100 + shift : 0) }   // a split precinct gives each block its share
export const lean = (L, key) => { const v = L.u.votes[key], a = total(v[0]), b = total(v[1]); return (a - b) / (a + b) * 100 }
export function rate(p, key = MIX) {   // Dave's five ratings on a set vote
  const v = p.L.u.votes[key] ? key : PRES, m = margins(p, v), d = p.t.slice(1), mean = f => total(d.map(f)) / d.length, all = [0, 1, 2, 3, 4, 5, 6].map(g => total(p.L.u.vap[g])); if (d.some(x => !x.num)) return null
  return Score.fiveRatings({ statewide: .5 + lean(p.L, v) / 200, shares: m.map(x => .5 + x / 200), groupsStatewide: groups(all), groupsByDistrict: d.map(x => groups(x.vap)), avgReock: mean(x => x.reock), avgPolsby: mean(x => x.polsby), peopleByCounty: d.map(x => x.counties) })
}
// Everything a goal may ask about, worked out only when asked. o: the real map's ratings, seconds, strokes, and so on
export function facts(p, o = {}) {
  const c = p.c = p.check(), box = {}, once = (k, f) => box[k] ??= f(), t = p.t.slice(1)
  const F = {
    p, o, n: p.n, whole: !c.loose.length && !c.empty, joined: !c.broken.length, range: c.empty ? 999 : c.range * 100, holes: c.holes.length,
    get off() { return once('off', () => t.map(x => Math.abs(x.off) * 100)) }, get dev() { return Math.max(...this.off) }, get split() { return once('split', () => p.splits().n) },
    get r() { return once('r', () => rate(p) ?? { proportionality: 0, competitiveness: 0, minority: 0, compactness: 0, splitting: 0 }) },
    m: (key = PRES) => once('m' + key, () => margins(p, key)), get D() { return this.m().filter(x => x > 0).length }, get R() { return this.m().filter(x => x < 0).length },
    get top() { return once('top', () => Math.max(...t.map(x => (1 - x.vap[1] / (x.vap[0] || 1)) * 100))) }, get sum() { return total(Object.values(this.r)) }, get beats() { return o.real ? Object.values(this.r).filter((x, i) => x >= o.real[i]).length : 0 },
    // how many districts reach into a set of counties, counting only places where people live
    into: set => t.filter(x => set.some(i => x.counties[i] > 0)).length, across: set => t.filter(x => { const a = total(set.map(i => x.counties[i])); return a > 0 && a < x.pop }).length,
    // feats of place. A split precinct counts wherever any of its blocks are
    get peak() { return once('peak', () => { const lo = Math.min(...p.L.u.land[0]), hi = Math.max(...p.L.u.land[1]); return t.some(x => x.num && x.lo === lo && x.hi === hi) }) },
    get inland() { return once('inland', () => { const out = new Set(); for (let i = 0; i < p.L.n; i++) if (p.L.edge[i]) { const o = p.split.get(i); if (!o) out.add(p.d[i]); else for (const e of o.E) if (e.v < 0) out.add(o.d[e.p]) } return t.filter((x, k) => x.num && !out.has(k + 1)).length }) },
    // the share of people still in the district they started in. o.base: the map he began from
    get kept() { return once('kept', () => { const b = o.base, pop = p.L.u.pop[0]; if (!b) return 0; let s = 0; for (let i = 0; i < p.L.n; i++) { const c = p.split.get(i); if (!c) { if (p.d[i] === b[i]) s += pop[i] } else for (let j = 0; j < c.n; j++) if (c.d[j] === b[i]) s += c.pop(j) } return s / p.L.total * 100 }) },
    torn: names => names.filter(c => { const l = p.L.byCity[p.L.u.cities.indexOf(c) + 1] ?? []; return new Set(l.flatMap(i => p.split.has(i) ? [...p.split.get(i).d] : [p.d[i]])).size > 1 }),
    get curve() { const v = p.L.u.votes[MIX] ? MIX : PRES; return once('curve', () => Score.partisan(.5 + lean(p.L, v) / 200, this.m(v).map(x => .5 + x / 200))) },
    get gap() { return once('gap', () => { const v = p.L.u.votes[PRES], a = p.tally(v[0]), b = p.tally(v[1]); let w = 0, all = 0; for (let k = 1; k <= p.n; k++) { const h = (a[k] + b[k]) / 2; w += a[k] > b[k] ? a[k] - h - b[k] : a[k] - (b[k] - h); all += h * 2 } return w / all * 100 }) },
  }
  return F
}
const more = (m, s, by) => m.filter(x => by > 0 ? x >= by : by < 0 ? x >= by : x > 0).length >= s, neg = m => m.map(x => -x)
const S = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`, party = { D: 'Democratic', R: 'Republican' }, folk = { D: 'Democrats', R: 'Republicans' }, few = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] ?? String(n)
const like = (x, r, w) => r !== undefined && x === r ? `, like ${w.real ?? 'the real map'}` : '', clock = s => s <= 90 ? `${s} seconds` : `${+(s / 60).toFixed(1)} minutes`
const seat = (n, a) => `${few(n)}${a ? ' ' + a : ''} seat${n === 1 ? '' : 's'}`
// name: [is it met?, how it reads, where he is now]. w: names and the real map's numbers for the wording
export const GOALS = {
  range: [(f, x) => f.range <= x + 1e-9, x => `Populations within ${x}% of each other`, f => `now ${f.range > 100 ? 'over 100' : f.range.toFixed(f.range < 1 ? 2 : 1)}%`],
  dev: [(f, x) => f.whole && f.dev <= x + 1e-9, x => `Every district within ${x}% of the right size`, f => `${f.off.filter(x => x <= f.o.cap).length} of ${f.n} so far`],
  even: [(f, c, x) => f.off.filter(y => y <= x + 1e-9).length >= c, (c, x) => `${c} districts within ${x}% of the right size`, (f, c, x) => `now ${f.off.filter(y => y <= x + 1e-9).length}`],
  comp: [(f, x) => f.r.compactness >= x, (x, w) => `A Compactness rating of ${x}${like(x, w.comp, w)}`, f => `now ${f.r.compactness}`],
  split: [(f, x) => f.split <= x, (x, w) => `${x ? `${few(x)} split ${x === 1 ? w.county : w.counties} or fewer` : `No split ${w.counties}`}${like(x, w.split, w)}`, f => `now ${f.split}`],
  win: [(f, P, s, by) => more(P === 'D' ? f.m() : neg(f.m()), s, by), (P, s, by) => by < 0 ? `${folk[P]} within ${S(-by, 'point')} in ${s === 1 ? 'one seat' : `${few(s).toLowerCase()} seats`}` : `${seat(s, party[P])}${by ? `, ${s === 1 ? '' : 'each '}won by ${S(by, 'point')} or more` : ''}`, (f, P, s, by) => { const m = (P === 'D' ? f.m() : neg(f.m())).sort((a, b) => b - a), k = m.filter(x => by > 0 ? x >= by : x > 0).length; return by < 0 && s === 1 ? `best so far ${m[0] >= 0 ? 'a win' : `${(-m[0]).toFixed(1)} short`}` : `now ${by < 0 ? m.filter(x => x >= by).length : k}` }],
  either: [(f, a, b) => !!a && f.D >= a || !!b && f.R >= b, (a, b) => !b ? seat(a, 'Democratic') : !a ? seat(b, 'Republican') : `${few(a)} Democratic seats or ${few(b).toLowerCase()} Republican seat${b === 1 ? '' : 's'}`, f => `now ${f.D} and ${f.R}`],
  close: [(f, c, x) => f.m().filter(y => Math.abs(y) < x).length >= c, (c, x) => `${seat(c)} within ${S(x, 'point')}`, (f, c, x) => `now ${f.m().filter(y => Math.abs(y) < x).length}`],
  seats: [(f, x) => f.D === x && f.R === f.n - x, (x, w) => `Exactly ${few(x).toLowerCase()} Democratic and ${few(w.n - x).toLowerCase()} Republican`, f => `now ${f.D} and ${f.R}`],
  off: [(f, x, k) => Math.abs(f.D - x) <= k, (x, k, w) => `Within ${few(k).toLowerCase()} of ${few(x).toLowerCase()} Democratic and ${few(w.n - x).toLowerCase()} Republican`, f => `now ${f.D} and ${f.R}`],
  spl: [(f, x) => f.r.splitting >= x, (x, w) => `A Splitting rating of ${x}${like(x, w.spl, w)}`, f => `now ${f.r.splitting}`],
  mino: [(f, x) => f.r.minority >= x, (x, w) => `A Minority rating of ${x}${like(x, w.mino, w)}`, f => `now ${f.r.minority}`],
  top: [(f, x) => f.top >= x, x => `One district where minority voters are ${x}% of voting-age people`, f => `best so far ${f.top.toFixed(1)}%`],
  beat: [(f, x) => f.beats >= x, (x, w) => `As good as ${w.real ?? 'the real map'} on ${x === 5 ? 'all five' : `${few(x).toLowerCase()} of the five`} ratings`, f => `now ${f.beats}`],
  sum: [(f, x) => f.sum >= x, x => `Five ratings that add up to ${x}`, f => `now ${f.sum}`],
  time: [(f, x) => f.o.time < x, x => `Done in under ${clock(x)}`, () => ''],
  strokes: [(f, x) => f.o.strokes <= x, x => `${x} strokes or fewer`, f => `now ${f.o.strokes}`],
  // the packs
  holes: [(f, x) => f.holes >= x, x => x === 1 ? 'One district completely inside another' : `${few(x)} districts, each completely inside another`, f => `now ${f.holes}`],
  egap: [(f, x) => Math.abs(f.gap) <= x, x => `An efficiency gap of ${x}% or less`, f => `now ${Math.abs(f.gap).toFixed(1)}%`],
  bell: [(f, x) => { const s = lean(f.p.L, PRES); return f.m().every(y => Math.abs(y - s) <= x) }, x => `Every district within ${x} points of the whole state`, (f, x) => { const s = lean(f.p.L, PRES); return `${f.m().filter(y => Math.abs(y - s) <= x).length} of ${f.n} so far` }],
  bias: [(f, x) => Math.abs(f.curve.seatsBias) * 100 <= x, x => `A seats bias of ${x}% or less`, f => `now ${Math.abs(f.curve.seatsBias * 100).toFixed(1)}%`],
  prop: [(f, x) => f.r.proportionality >= x, x => `A Proportionality rating of ${x}`, f => `now ${f.r.proportionality}`],
  cube: [(f, x) => Math.abs(f.curve.seatShare * 100 - cube(f)) <= x, x => `A share of seats within ${x} points of what the cube law predicts`, f => `now ${Math.abs(f.curve.seatShare * 100 - cube(f)).toFixed(1)}`],
  rule: [(f, k) => ruled(f) >= k, (k, w) => `The winner gets the most seats in ${k === w.races ? `all ${k}` : `${k} of ${w.races}`} elections`, f => `now ${ruled(f)}`],
  safe: [(f, x) => f.m().every(y => Math.abs(y) >= x), x => `No seat closer than ${x} points`, (f, x) => `${f.m().filter(y => Math.abs(y) < x).length} still closer`],
  packed: [(f, k, x) => ['D', 'R'].some(P => { const m = P === 'D' ? f.m() : neg(f.m()), w = m.filter(y => y > 0); return w.length && w.length <= k && w.every(y => y >= x) }), (k, x) => `One party held to ${few(k).toLowerCase()} seats, each won by ${x} points or more`, f => `now ${f.D} and ${f.R}`],
  crack: [(f, P, by) => holding(f).every(x => (P === 'D' ? x : -x) >= Math.max(by, 1e-9)), (P, by, w) => `${folk[P]} win every district that reaches into ${w.place}${by ? `, by ${by} points or more` : ''}`, (f, P, by) => { const h = holding(f); return `${h.filter(x => (P === 'D' ? x : -x) >= Math.max(by, 1e-9)).length} of ${h.length}` }],
  dummy: [(f, a, b, x) => ['D', 'R'].some(P => { const m = P === 'D' ? f.m() : neg(f.m()); return m.filter(y => y > 0).length >= a[P] && m.filter(y => y > x).length <= b[P] }), (a, b, x) => `Win ${few(a.D).toLowerCase()} seats for either party, but ${b.D ? `keep only ${few(b.D).toLowerCase()}` : 'lose every one'} if the vote moves ${x} points against it`, (f, a, b, x) => `now ${f.D} and ${f.R}, or ${f.m().filter(y => y > x).length} and ${neg(f.m()).filter(y => y > x).length} after a swing`],
  ugly: [(f, x) => Math.min(...f.p.t.slice(1).map(y => y.num ? y.polsby * 100 : 100)) <= x, x => `One district with a Polsby-Popper score of ${x / 100} or less`, f => `now ${Math.min(...f.p.t.slice(1).map(y => y.num ? y.polsby : 1)).toFixed(3)}`],
  across: [(f, k) => f.across(f.o.set) <= k, (k, w) => `${few(k)} district${k === 1 ? '' : 's'} at most ${k === 1 ? 'crosses' : 'cross'} ${w.line}`, f => `now ${f.across(f.o.set)}`],
  into: [(f, k) => f.into(f.o.set) <= k, (k, w) => `${w.place} in ${few(k).toLowerCase()} district${k === 1 ? '' : 's'} or fewer`, f => `now ${f.into(f.o.set)}`],
  cities: [(f, ...c) => !f.torn(c).length, (...c) => { c.pop(); return `${names(c)} each in one piece` }, (f, ...c) => { const l = f.torn(c); return l.length ? `${names(l)} ${l.length === 1 ? 'is' : 'are'} split` : '' }],
  touch: [f => !f.inland, () => 'No district landlocked, so each one touches the edge of the state', f => `${f.inland} landlocked`],
  summit: [f => f.peak, () => 'One district that holds both the highest and the lowest ground in the state', () => 'not yet'],
  kept: [(f, x) => f.kept >= x, x => `At least ${x}% of people still in the district they started in`, f => `now ${f.kept.toFixed(1)}%`],
  // feats of the hand, counted while he plays. o.u: undos, o.e: things erased, o.run: golds in a row
  clean: [f => !f.o.u && !f.o.e, () => 'Not one undo, and never the eraser', f => f.o.u || f.o.e ? 'not on this try' : 'so far, so good'],
  twice: [(f, n = 2) => (f.o.run ?? 0) >= n, () => 'Two golds in a row, on two fresh maps', f => `${f.o.run ?? 0} in a row`],
  flip: [(f, k, a, b) => flips(f, a, b) >= k, (k, a, b, w) => `${seat(k)} that ${k === 1 ? 'switches' : 'switch'} parties between ${w.a} and ${w.b}`, (f, k, a, b) => `now ${flips(f, a, b)}`],
}
const names = l => l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`
const cube = f => { const v = .5 + lean(f.p.L, f.p.L.u.votes[MIX] ? MIX : PRES) / 200; return v ** 3 / (v ** 3 + (1 - v) ** 3) * 100 }
const flips = (f, a, b) => { const x = f.m(a), y = f.m(b); return x.filter((v, i) => v > 0 !== y[i] > 0).length }
const holding = f => { const t = f.p.t.slice(1); return f.m().filter((_, k) => f.o.set.some(i => t[k].counties[i] > 0)) }
export const racesOf = L => Object.keys(L.u.votes).filter(k => !/COMP|ROFF|SPEC/.test(k) && +k.slice(0, 2) >= 12 && +k.slice(0, 2) < 22)   // the newer votes aren't for games
const ruled = f => racesOf(f.p.L).filter(k => { const s = lean(f.p.L, k), m = f.m(k), d = m.filter(x => x > 0).length, r = m.filter(x => x < 0).length; return s > 0 ? d > r : r > d }).length
export const met = (g, f) => GOALS[g[0]][0](f, ...g.slice(1))
export const read = (g, w) => GOALS[g[0]][1](...g.slice(1), w)
export const sofar = (g, f) => GOALS[g[0]][2](f, ...g.slice(1))
// Medals build on each other: gold needs everything silver and bronze need. 0 none, 1 bronze, 2 silver, 3 gold. Diamond is a feat of its own, on top of gold
export function medal(levels, f) { let k = 0; while (k < levels.length && levels[k].every(g => met(g, f))) k++; return k }
export const sound = f => f.whole && f.joined && (f.o.cap ? f.dev <= f.o.cap + 1e-9 : f.range <= 10 + 1e-9)   // what every challenge needs before any medal
