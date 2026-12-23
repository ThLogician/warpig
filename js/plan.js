// A state's precincts and one map drawn on them: people, votes, borders and scores. No screen code in here.
import { load } from './model.js'
import * as Score from './scores.js'
export const unrle = r => { const o = []; for (let i = 0; i < r.length; i += 2) for (let n = r[i]; n--;) o.push(r[i + 1]); return o }
export const rle = a => { const o = []; for (const x of a) o.length && o.at(-1) === x ? o[o.length - 2]++ : o.push(1, x); return o }
const SETS = new Map()
// Everything about a state that never changes while drawing
export async function land(st) {
  if (SETS.has(st)) return SETS.get(st)
  const u = await load(`data/units/${st}.json`), [s, t] = u.topo.t, n = u.n
  const arcs = u.topo.a.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * s[0] + t[0], (y += dy) * s[1] + t[1]]) })
  const sideA = new Int32Array(arcs.length).fill(-1), sideB = new Int32Array(arcs.length).fill(-1), box = new Float64Array(n * 4)
  const ring = (r, id) => { const o = []; for (const i of r) { const k = i < 0 ? ~i : i, a = arcs[k]; if (sideA[k] < 0) sideA[k] = id; else if (sideA[k] !== id) sideB[k] = id; if (i < 0) for (let j = a.length - (o.length ? 2 : 1); j >= 0; j--) o.push(a[j]); else for (let j = o.length ? 1 : 0; j < a.length; j++) o.push(a[j]) } return o }
  const shapes = u.topo.g.map((g, id) => { const p = g.map(poly => poly.map(r => ring(r, id))), b = [1e9, 1e9, -1e9, -1e9]; for (const q of p) for (const [x, y] of q[0]) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y } box.set(b, id * 4); return p })
  // which precinct is under a point: a grid of small boxes, then an exact test
  const all = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) { if (box[i * 4] > box[i * 4 + 2]) continue; all[0] = Math.min(all[0], box[i * 4]); all[1] = Math.min(all[1], box[i * 4 + 1]); all[2] = Math.max(all[2], box[i * 4 + 2]); all[3] = Math.max(all[3], box[i * 4 + 3]) }
  const G = Math.ceil(Math.sqrt(n)), gw = (all[2] - all[0]) / G || 1, gh = (all[3] - all[1]) / G || 1, cells = Array.from({ length: G * G }, () => [])
  const col = x => Math.max(0, Math.min(G - 1, Math.floor((x - all[0]) / gw))), row = y => Math.max(0, Math.min(G - 1, Math.floor((y - all[1]) / gh)))
  for (let i = 0; i < n; i++) if (box[i * 4] <= box[i * 4 + 2]) for (let c = col(box[i * 4]); c <= col(box[i * 4 + 2]); c++) for (let r = row(box[i * 4 + 1]); r <= row(box[i * 4 + 3]); r++) cells[c * G + r].push(i)
  const inside = (id, x, y) => { let hit = false; for (const p of shapes[id]) for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit } return hit }
  const find = (x, y) => { if (x < all[0] || x > all[2] || y < all[1] || y > all[3]) return -1; for (const i of cells[col(x) * G + row(y)]) if (x >= box[i * 4] && x <= box[i * 4 + 2] && y >= box[i * 4 + 1] && y <= box[i * 4 + 3] && inside(i, x, y)) return i; return -1 }
  const inBox = (x0, y0, x1, y1) => { const o = []; for (let i = 0; i < n; i++) { const x = u.xy[i * 2] / 1e4, y = u.xy[i * 2 + 1] / 1e4; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) o.push(i) } return o }
  const near = Array.from({ length: n }, () => []); u.near.forEach((l, i) => { for (const j of l) { near[i].push(j); near[j].push(i) } })
  const edge = new Uint8Array(n); for (let i = 0; i < u.borders.length; i += 3) if (u.borders[i + 1] < 0) edge[u.borders[i]] = 1
  const byCounty = u.counties.map(() => []); u.county.forEach((c, i) => byCounty[c].push(i))
  const isle = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (isle[i] < 0) { const q = [i]; isle[i] = i; for (let j = 0; j < q.length; j++) for (const x of near[q[j]]) if (isle[x] < 0) { isle[x] = i; q.push(x) } }   // which island each precinct is on
  const city = unrle(u.city), byCity = [[], ...u.cities.map(() => [])]; city.forEach((c, i) => byCity[c].push(i))
  const L = { st, u, n, isle, city, byCity, arcs, sideA, sideB, shapes, find, inBox, near, edge, byCounty, total: u.pop[0].reduce((a, b) => a + b, 0), at: i => [u.xy[i * 2] / 1e4, u.xy[i * 2 + 1] / 1e4], index: new Map(u.ids.map((k, i) => [k, i])) }
  SETS.set(st, L); if (SETS.size > 3) SETS.delete(SETS.keys().next().value)
  return L
}
export const lineOf = (L, keep) => { const c = []; L.arcs.forEach((a, i) => { if (keep(L.sideA[i], L.sideB[i])) c.push(a) }); return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: c } } }
export const borders = (L, d) => lineOf(L, (a, b) => b < 0 || d[a] !== d[b])

function circle(points) {   // the smallest circle around a set of points
  const s = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const half = l => { const h = []; for (const p of l) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
  const hull = [...half(s), ...half([...s].reverse())]; if (!hull.length) return 0
  const far = (c, p) => Math.hypot(p[0] - c[0], p[1] - c[1]) > c[2] * (1 + 1e-10), two = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2]
  const three = (a, b, c) => { const d = 2 * turn(a, b, c), q = p => p[0] ** 2 + p[1] ** 2, x = (q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d, y = (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d; return [x, y, Math.hypot(a[0] - x, a[1] - y)] }
  let c = [...hull[0], 0]; hull.forEach((p, i) => { if (far(c, p)) { c = [...p, 0]; for (let j = 0; j < i; j++) if (far(c, hull[j])) { c = two(p, hull[j]); for (let k = 0; k < j; k++) if (far(c, hull[k])) c = three(p, hull[j], hull[k]) } } }); return c[2] * 2
}
const GR = ['minority', 'black', 'hispanic', 'asian', 'native', 'pacific'], shares = v => { const t = v[0] || 1; return { minority: 1 - v[1] / t, hispanic: v[2] / t, black: v[3] / t, asian: v[4] / t, native: v[5] / t, pacific: v[6] / t } }
export { GR, shares }
export class Plan {
  constructor(L, n, d) { this.L = L; this.n = n; this.d = Uint16Array.from(d ?? new Uint16Array(L.n)); this.round = new Map(); this.shift = 0; this.vote = pickVote(L) }
  get ideal() { return this.L.total / this.n }
  count(changed) {   // totals for every district; the slow part, the circles, only for the ones that changed
    const { L, n, d } = this, u = L.u, C = u.counties.length, [vd, vr, vt] = votesOf(L, this.vote, this.shift), t = Array.from({ length: n + 1 }, () => ({ pop: 0, dem: 0, rep: 0, all: 0, num: 0, area: 0, edge: 0, lo: 1e9, hi: -1e9, top: -1, lift: 0, steep: 0, vap: [0, 0, 0, 0, 0, 0, 0], tot: [0, 0, 0, 0, 0, 0, 0], counties: new Array(C).fill(0) }))
    const [lo, hi, avg, slope] = u.land; for (let i = 0; i < L.n; i++) { const x = t[d[i]], p = u.pop[0][i], a = u.area[i]; if (lo[i] < x.lo) x.lo = lo[i]; if (hi[i] > x.hi) { x.hi = hi[i]; x.top = i } x.lift += avg[i] * a; x.steep += slope[i] * a; x.num++; x.pop += p; x.dem += vd[i]; x.rep += vr[i]; x.all += vt[i]; x.area += a / 1e8; x.counties[u.county[i]] += p; for (let g = 0; g < 7; g++) { x.vap[g] += u.vap[g][i]; x.tot[g] += u.pop[g][i] } }
    const b = u.borders; for (let i = 0; i < b.length; i += 3) { const p = d[b[i]], q = b[i + 1] < 0 ? -1 : d[b[i + 1]]; if (p !== q) { const m = b[i + 2] / 1e5; t[p].edge += m; if (q >= 0) t[q].edge += m } }
    const want = new Set([...(changed ?? t.keys())].filter(k => k && t[k].num)); for (const k of changed ?? t.keys()) if (!t[k]?.num) this.round.delete(k)
    if (want.size) { const pts = new Map([...want].map(k => [k, []])); L.arcs.forEach((a, i) => { const p = d[L.sideA[i]], q = L.sideB[i] < 0 ? -1 : d[L.sideB[i]]; if (p === q) return; const x = pts.get(p), y = pts.get(q); if (x) for (const z of a) x.push(z); if (y) for (const z of a) y.push(z) }); for (const [k, v] of pts) this.round.set(k, circle(v)) }
    t.forEach((x, k) => { const a = x.area * 1e8 || 1; x.lift /= a; x.steep /= a * 10; x.off = (x.pop - this.ideal) / this.ideal; x.m = x.dem + x.rep ? (x.dem - x.rep) / (x.dem + x.rep) * 100 : 0; x.reock = k && x.num ? Score.reock(x.area, this.round.get(k)) : 0; x.polsby = x.edge ? Score.polsbyPopper(x.area, x.edge) : 0; x.split = x.counties.reduce((s, c, i) => s + (c > 0 && c < this.countyPop[i]), 0) })
    return this.t = t
  }
  get countyPop() { return this.cp ??= this.L.byCounty.map(l => l.reduce((s, i) => s + this.L.u.pop[0][i], 0)) }
  statewide() { const t = this.t, s = k => t.reduce((a, x) => a + x[k], 0); return { dem: s('dem'), rep: s('rep'), v: s('dem') / (s('dem') + s('rep')), vap: [0, 1, 2, 3, 4, 5, 6].map(g => t.reduce((a, x) => a + x.vap[g], 0)) } }
  scores() {
    const d = this.t.slice(1); if (d.some(x => !(x.dem + x.rep))) return null
    const w = this.statewide(), mean = f => d.reduce((a, x) => a + f(x), 0) / d.length
    const r = Score.fiveRatings({ statewide: w.v, shares: d.map(x => x.dem / (x.dem + x.rep)), groupsStatewide: shares(w.vap), groupsByDistrict: d.map(x => shares(x.vap)), avgReock: mean(x => x.reock), avgPolsby: mean(x => x.polsby), peopleByCounty: d.map(x => x.counties) })
    return r
  }
  pvi() {   // the average of the last two presidential votes in the file, next to the whole country's
    const { L, n, d } = this, A = L.u.votes['16_PRES'], B = L.u.votes['20_PRES']; if (!A || !B) return null; const s = Array.from({ length: n + 1 }, () => [0, 0, 0, 0]); for (let i = 0; i < L.n; i++) { const x = s[d[i]]; x[0] += A[0][i]; x[1] += A[1][i]; x[2] += B[0][i]; x[3] += B[1][i] }
    return s.map(lean)
  }
  splits() { const C = this.L.u.counties.length; let n = 0, pieces = 0; for (let c = 0; c < C; c++) { const k = this.t.slice(1).filter(x => x.counties[c] > 0).length; if (k > 1) { n++; pieces += k } } return { n, pieces } }
  parts(k) { const { L, d } = this, seen = new Uint8Array(L.n), out = []; for (let i = 0; i < L.n; i++) if (d[i] === k && !seen[i]) { const q = [i]; seen[i] = 1; for (let j = 0; j < q.length; j++) for (const x of L.near[q[j]]) if (!seen[x] && d[x] === k) { seen[x] = 1; q.push(x) } out.push(q) } return out.sort((a, b) => b.length - a.length) }
  check() {
    const { L, n, d } = this, loose = [], broken = [], holes = [], strays = []; for (let i = 0; i < L.n; i++) if (!d[i]) loose.push(i)
    for (let k = 1; k <= n; k++) {
      const p = this.parts(k); if (!p.length) continue
      // A district may reach across water to another island, but its land on any one island has to connect
      const on = new Set(), cut = p.filter(q => on.has(L.isle[q[0]]) || !on.add(L.isle[q[0]])); if (cut.length) broken.push([k, cut])
      const round = new Set(); let out = false; for (const i of p.flat()) { if (L.edge[i]) out = true; for (const x of L.near[i]) if (d[x] !== k) round.add(d[x]) } if (!out && round.size === 1 && !round.has(0)) holes.push(k)
    }
    for (let i = 0; i < L.n; i++) { const l = L.near[i]; if (!l.length || l.some(x => d[x] === d[i] && d[i])) continue; const a = d[l[0]]; if (a && a !== d[i] && l.every(x => d[x] === a)) strays.push([i, a]) }
    const full = this.t.slice(1).filter(x => x.num), pops = full.map(x => x.pop), range = full.length > 1 ? (Math.max(...pops) - Math.min(...pops)) / this.ideal : 0
    return { loose, broken, holes, strays, range, empty: n - full.length }
  }
}
// Dave's uses the same yardstick: the country voted 51.54% Democratic, on average, in 2016 and 2020
export const lean = ([a, b, c, d]) => a + b && c + d ? (a / (a + b) + c / (c + d)) * 50 - 51.54 : null
export const pviText = v => v === null || v === undefined ? '\u2013' : Math.abs(v) < .5 ? 'Even' : `${v > 0 ? 'D' : 'R'}+${Math.round(Math.abs(v))}`
const parts = k => k.slice(4).split('+')
export const hasVote = (L, k) => typeof k === 'string' && (k.startsWith('mix:') ? parts(k).every(x => L.u.votes[x]) : !!L.u.votes[k])
export const pickVote = L => ['16-20_COMP', '20_PRES'].find(k => L.u.votes[k]) ?? Object.keys(L.u.votes)[0]
const moved = new Map()
function mixed(L, key) {   // his own blend: every election counts the same, however many people voted
  const k = L.st + key; if (moved.has(k)) return moved.get(k)
  const l = parts(key).map(x => L.u.votes[x]), all = l.map(v => v[0].reduce((a, b) => a + b, 0) + v[1].reduce((a, b) => a + b, 0)), mid = all.reduce((a, b) => a + b, 0) / l.length
  const out = [0, 1, 2].map(j => Array.from({ length: L.n }, (_, i) => l.reduce((a, v, e) => a + v[j][i] * mid / all[e], 0) / l.length)); moved.set(k, out); return out
}
export function votesOf(L, key, shift) {
  const v = key.startsWith('mix:') ? mixed(L, key) : L.u.votes[key]; if (!shift) return v
  const k = L.st + key + shift; if (!moved.has(k)) { if (moved.size > 8) moved.clear(); const a = v[0].map((d, i) => { const t = d + v[1][i]; return t ? Math.max(0, Math.min(t, d + t * shift / 200)) : 0 }); moved.set(k, [a, v[0].map((d, i) => d + v[1][i] - a[i]), v[2]]) } return moved.get(k)
}
const OFFICE = { PRES: 'President', SEN: 'US Senate', GOV: 'Governor', LTG: 'Lt. Governor', AG: 'Attorney General', CONG: 'US House', COMP: 'blend', SOS: 'Secretary of State', TREAS: 'Treasurer', AUD: 'Auditor', SEN_ROFF: 'US Senate runoff', SEN_SPEC: 'US Senate special' }
export const voteParts = k => k.startsWith('mix:') ? parts(k).map(voteName).join(', ') : ''
export const voteName = k => { if (k.startsWith('mix:')) return `Your blend of ${parts(k).length}`; const [y, ...r] = k.split('_'), o = r.join('_'); return o === 'COMP' ? `20${y.replace('-', '\u201320')} blend` : `20${y} ${OFFICE[o] ?? r.join(' ').toLowerCase()}` }
export { Score }
