// A state's precincts and one map drawn on them: people, votes, borders and scores. No screen code in here.
import { S, STATES, load, shapes, duo, MORE } from './model.js'
import { areas } from './pack.js'
import { locator, shapeOf, boxOf, lineAt, around } from './shape.js'
import { blocks } from './blocks.js'
import * as Score from './scores.js'
export const unrle = r => { const o = []; for (let i = 0; i < r.length; i += 2) for (let n = r[i]; n--;) o.push(r[i + 1]); return o }
export const rle = a => { const o = []; for (const x of a) o.length && o.at(-1) === x ? o[o.length - 2]++ : o.push(1, x); return o }
const SETS = new Map()
// Everything about a state that never changes while drawing
export async function land(st) {
  if (SETS.has(st)) return SETS.get(st); const late1 = FRESH.includes(st) ? load(`data/new/${st}.json`).catch(() => null) : null
  const [u, t] = await Promise.all([load(`data/units/${st}.json`), shapes(st)]), n = u.n, find = locator(t)
  if (!u.told) { u.told = 1; const code = u.counties.map(() => 0); u.county.forEach((c, i) => { code[c] ||= +u.ids[i].slice(2, 5) }); u.counties = u.counties.map((c, i, l) => ({ '02063': 'Chugach', '02066': 'Copper River' })[c] ?? (code[i] >= 500 && l.indexOf(c) !== l.lastIndexOf(c) ? `${c} City` : c)) }   // Richmond the city, and Richmond the county
  const inBox = (x0, y0, x1, y1) => { const o = []; for (let i = 0; i < n; i++) { const x = u.xy[i * 2] / 1e4, y = u.xy[i * 2 + 1] / 1e4; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) o.push(i) } return o }
  const near = Array.from({ length: n }, () => []); u.near.forEach((l, i) => { for (const j of l) { near[i].push(j); near[j].push(i) } })
  const edge = new Uint8Array(n); for (let i = 0; i < u.borders.length; i += 3) if (u.borders[i + 1] < 0) edge[u.borders[i]] = 1
  const byCounty = u.counties.map(() => []); u.county.forEach((c, i) => byCounty[c].push(i))
  const isle = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (isle[i] < 0) { const q = [i]; isle[i] = i; for (let j = 0; j < q.length; j++) for (const x of near[q[j]]) if (isle[x] < 0) { isle[x] = i; q.push(x) } }   // which island each precinct is on
  const city = unrle(u.city), byCity = [[], ...u.cities.map(() => [])]; city.forEach((c, i) => byCity[c].push(i))
  let rims; const rim = i => { if (!rims) { rims = Array.from({ length: n }, () => []); const b = u.borders; for (let k = 0; k < b.length; k += 3) { rims[b[k]].push([b[k + 1], b[k + 2]]); if (b[k + 1] >= 0) rims[b[k + 1]].push([b[k], b[k + 2]]) } } return rims[i] }   // each neighbor, and how long the shared border is
  const L = { st, u, n, t, isle, city, byCity, rim, find: (x, y) => Math.max(-1, find(x, y)), inBox, near, edge, byCounty, total: u.pop[0].reduce((a, b) => a + b, 0), at: i => [u.xy[i * 2] / 1e4, u.xy[i * 2 + 1] / 1e4], index: new Map(u.ids.map((k, i) => [k, i])), shape: i => shapeOf(t, i), box: (i, b) => boxOf(t, i, b) }
  if (late1) fresh(L, await late1); if (S.set.hub) await newer(L).catch(() => 0); SETS.set(st, L); if (SETS.size > 3) SETS.delete(SETS.keys().next().value)
  return L
}
export const lineOf = (L, keep) => { const c = [], { right, left } = L.t; for (let a = 0; a < right.length; a++) if (keep(right[a], left[a])) c.push(lineAt(L.t, [a])); return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: c } } }

const GR = ['minority', 'black', 'hispanic', 'asian', 'native', 'pacific'], shares = v => { const t = v[0] || 1; return { minority: 1 - v[1] / t, hispanic: v[2] / t, black: v[3] / t, asian: v[4] / t, native: v[5] / t, pacific: v[6] / t } }
export { GR, shares }

// ---- a precinct cut into its census blocks ----
// c: the file of blocks it sits in, or a real map's own small file. Everything here adds back up to the whole precinct: people exactly, votes by each block's share of voting-age people, borders to their full length.
// It keeps its own copy of what it needs, so the file can be let go, and every plan of the state shares it.
export function cutUp(L, c, u) {
  const first = L.bk.first[u], n = L.bk.per[u], at = c.at ? c.at.get(u) : first - c.first, S = c.people.slice(at * 14, (at + n) * 14), sum = j => { let s = 0; for (let b = 0; b < n; b++) s += S[b * 14 + j]; return s }
  const q0 = c.ring[c.face[at]], q1 = c.ring[c.face[at + n]], no = new Map(), A = []; for (let q = q0; q < q1; q++) { const a = c.ref[q] < 0 ? ~c.ref[q] : c.ref[q]; if (!no.has(a)) { no.set(a, A.length); A.push(a) } }
  const off = new Int32Array(A.length + 1); A.forEach((a, i) => { off[i + 1] = off[i] + c.off[a + 1] - c.off[a] }); const x = new Int32Array(off[A.length]), y = new Int32Array(off[A.length]); A.forEach((a, i) => { x.set(c.x.subarray(c.off[a], c.off[a + 1]), off[i]); y.set(c.y.subarray(c.off[a], c.off[a + 1]), off[i]) })
  const here = f => f >= at && f < at + n ? f - at : -1, t = { n, off, x, y, right: Int32Array.from(A, a => here(c.right[a])), left: Int32Array.from(A, a => here(c.left[a])), face: c.face.slice(at, at + n + 1).map(v => v - c.face[at]), ring: c.ring.slice(c.face[at], c.face[at + n] + 1).map(v => v - q0), ref: c.ref.slice(q0, q1).map(v => v < 0 ? ~no.get(~v) : no.get(v)) }
  const area = areas(t).map(v => Math.max(0, v)), whole = area.reduce((p, v) => p + v, 0) || 1; for (let b = 0; b < n; b++) area[b] *= L.u.area[u] / whole
  const va = sum(7), all = sum(0), w = area.map((v, b) => va ? S[b * 14 + 7] / va : all ? S[b * 14] / all : L.u.area[u] ? v / L.u.area[u] : 1 / n)
  // the plain count, for the states that use it: shared out like the adjusted one, and adding up exactly
  const raw = L.u.raw ? (() => { const R = L.u.raw[u], f = Array.from(w, (_, b) => all ? S[b * 14] * R / all : area[b] / (L.u.area[u] || 1) * R), o = f.map(Math.floor); let left = Math.round(R - o.reduce((a, b) => a + b, 0)); f.map((v, b) => [v - o[b], b]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, b]) => { o[b]++ }); return o })() : null
  // borders: inside the precinct, against another precinct, or along the edge of the state
  const E = A.map((a, i) => {
    let len = 0; for (let k = off[i], e = off[i + 1] - 1; k < e; k++) len += Math.hypot(x[k + 1] - x[k], y[k + 1] - y[k])
    const r = t.right[i], l = t.left[i]; if (r >= 0 && l >= 0) return { a: i, p: r, q: l, v: u, g: -1, len }
    const o = r >= 0 ? c.left[a] : c.right[a], g = o >= 0 ? c.glob ? c.glob[o] : c.first + o : o < -1 ? -2 - o : -1; return { a: i, p: r >= 0 ? r : l, q: -1, v: g < 0 ? -1 : L.bk.of(g), g, len }
  })
  const real = new Map(), mine = new Map(); for (const [v, m] of L.rim(u)) real.set(v, (real.get(v) ?? 0) + m); let r0 = 0, m0 = 0; for (const e of E) if (e.q < 0) mine.set(e.v, (mine.get(e.v) ?? 0) + e.len); for (const [v, m] of mine) if (real.has(v)) { r0 += real.get(v); m0 += m }
  const f = m0 ? r0 / m0 : 1, next = Array.from({ length: n }, () => []), to = new Map(); for (const e of E) { e.len *= e.q >= 0 || !real.has(e.v) ? f : real.get(e.v) / mine.get(e.v); if (e.q >= 0) { next[e.p].push([u, first + e.q]); next[e.q].push([u, first + e.p]) } else if (e.v >= 0) { next[e.p].push([e.v, e.g]); to.has(e.v) ? to.get(e.v).push(e.p) : to.set(e.v, [e.p]) } }
  const mids = area.length ? Array.from(area, (_, b) => { const q = boxOf(t, b); return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2] }) : []
  // some precincts come in several pieces and still count as one place, so their blocks stay joined too: each piece reaches for the nearest block of the others
  const part = new Int32Array(n).fill(-1); let parts = 0; for (let b = 0; b < n; b++) if (part[b] < 0) { const q = [b]; part[b] = parts; for (const a of q) for (const [v, g] of next[a]) if (v === u && part[g - first] < 0) { part[g - first] = parts; q.push(g - first) } parts++ }
  while (parts > 1) { let d = 1e9, p = 0, q = 0; for (let a = 0; a < n; a++) if (part[a] === part[0]) for (let b = 0; b < n; b++) if (part[b] !== part[0]) { const z = (mids[a][0] - mids[b][0]) ** 2 + (mids[a][1] - mids[b][1]) ** 2; if (z < d) { d = z; p = a; q = b } } next[p].push([u, first + q]); next[q].push([u, first + p]); const old = part[q], to0 = part[0]; for (let b = 0; b < n; b++) if (part[b] === old) part[b] = to0; parts-- }
  for (const v of L.near[u]) if (!to.has(v)) { const [X, Y] = L.at(v); let best = 0, d = 1e9; mids.forEach((m, b) => { const z = (m[0] - X) ** 2 + (m[1] - Y) ** 2; if (z < d) { d = z; best = b } }); to.set(v, [best]); next[best].push([v, -1]) }   // joined by a bridge or a corner, not a border
  const tract = c.tract.slice(at, at + n), block = c.block.slice(at, at + n), zero = (v, k) => String(v).padStart(k, '0')
  return { u, first, n, t, w, area, E, next, to, raw, place: c.place.slice(at, at + n), water: c.water.slice(at, at + n), pop: b => S[b * 14], people: (b, j) => S[b * 14 + j], id: b => L.u.ids[u].slice(0, 5) + zero(tract[b], 6) + zero(block[b], 4) }
}
// Opens every precinct a saved or official map splits, a few files at a time. b: precinct to its blocks' districts, in runs
export async function recut(P, b, tell) {
  const L = P.L, by = new Map(), l = Object.entries(b ?? {}).filter(([u]) => +u < L.n); if (!l.length) return; const bk = await blocks(L), kept = L.cuts ??= new Map(), few = await bk.few(l.map(([u]) => +u).filter(u => !kept.has(u))); let rest = performance.now()
  if (few) for (const [u] of l) if (!kept.has(+u) && few.at.has(+u)) { kept.set(+u, cutUp(L, few, +u)); if (performance.now() - rest > 24) { await new Promise(r => setTimeout(r)); rest = performance.now() } }   // a big map is cut a little at a time, so nothing stutters
  for (const [u, r] of l) { const c = bk.file[u], a = unrle(r); if (a.length !== bk.per[u] || a.some(k => k > P.n)) continue; by.has(c) ? by.get(c).push([+u, a]) : by.set(c, [[+u, a]]) }
  const files = [...by.keys()]; let at = 0, done = 0; const some = async () => { while (at < files.length) { const c = files[at++], t = by.get(c).some(([u]) => !L.cuts?.has(u)) ? await bk.want(c) : null; for (const [u, a] of by.get(c)) P.open(u, t).d.set(a); tell?.(++done, files.length) } }
  await Promise.all([some(), some(), some(), some(), some(), some()]); P.tidy()
}
// The lines between districts, as one shape
export function edges(P) {
  const { L, d, mark } = P, g = lineOf(L, (a, b) => b >= 0 && !mark[a] && !mark[b] && d[a] !== d[b]); for (const o of P.split.values()) for (const e of o.E) { if (e.q < 0 && (e.v < 0 || mark[e.v] && e.v < o.u)) continue; if (o.d[e.p] !== (e.q >= 0 ? o.d[e.q] : P.of(e.v, e.g))) g.geometry.coordinates.push(lineAt(o.t, [e.a])) } return g
}

// Five states count people in prison at home for their legislatures but not for Congress, so their House maps balance only by the plain census count
export const PLAIN = ['CO', 'CT', 'MT', 'NY', 'PA'], plain = (st, level) => level === 'congress' && PLAIN.includes(st)
export class Plan {   // seats: how many members each district elects, for the few states where that varies. raw: use the plain census count
  constructor(L, n, d, seats, raw) { this.L = L; this.raw = !!raw && !!L.u.raw; this.pops = this.raw ? L.u.raw : L.u.pop[0]; this.total = this.raw ? this.pops.reduce((a, b) => a + b, 0) : L.total; this.n = n; this.seats = seats?.length === n ? seats : null; this.members = this.seats?.reduce((a, b) => a + b, 0) ?? n; this.d = Uint16Array.from(d ?? new Uint16Array(L.n)); this.round = new Map(); this.shift = 0; this.vote = pickVote(L); this.split = new Map(); this.mark = new Uint8Array(L.n) }
  get ideal() { return this.total / this.members }   // people for each member
  fair(k) { return this.ideal * (this.seats?.[k - 1] ?? 1) }
  // A split precinct keeps its main district in d, so anything that only looks there still makes sense. Its blocks are in split.
  open(u, c) { let o = this.split.get(u); if (!o) { const all = this.L.cuts ??= new Map(); if (!all.has(u)) all.set(u, cutUp(this.L, c, u)); o = { ...all.get(u) }; o.d = new Uint16Array(o.n).fill(this.d[u]); this.split.set(u, o); this.mark[u] = 1 } return o }
  num(o, b) { return this.raw ? o.raw[b] : o.pop(b) }   // people in one block, by whichever count this map uses
  close(u) { this.split.delete(u); this.mark[u] = 0 }
  tidy() {   // precincts whose blocks all agree again are whole again
    const shut = []; for (const o of this.split.values()) { const by = new Map(); for (let b = 0; b < o.n; b++) { const x = by.get(o.d[b]) ?? [0, 0]; x[0] += this.num(o, b); x[1] += o.area[b]; by.set(o.d[b], x) } const top = [...by].sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1])[0][0]; this.d[o.u] = top; if (by.size === 1) { this.close(o.u); shut.push(o.u) } } return shut
  }
  of(u, g) { const o = this.split.get(u); return o ? o.d[g - o.first] : this.d[u] }
  count(changed) {   // totals for every district; the slow part, the circles, only for the ones that changed
    const { L, n, d, split, mark } = this, u = L.u, C = u.counties.length, [vd, vr, vt] = votesOf(L, this.vote, this.shift), t = Array.from({ length: n + 1 }, () => ({ pop: 0, dem: 0, rep: 0, all: 0, num: 0, area: 0, edge: 0, lo: 1e9, hi: -1e9, top: -1, lift: 0, steep: 0, vap: [0, 0, 0, 0, 0, 0, 0], tot: [0, 0, 0, 0, 0, 0, 0], counties: new Array(C).fill(0) }))
    const [lo, hi, avg, slope] = u.land; for (let i = 0; i < L.n; i++) { if (mark[i]) continue; const x = t[d[i]], p = this.pops[i], a = u.area[i]; if (lo[i] < x.lo) x.lo = lo[i]; if (hi[i] > x.hi) { x.hi = hi[i]; x.top = i } x.lift += avg[i] * a; x.steep += slope[i] * a; x.num++; x.pop += p; x.dem += vd[i]; x.rep += vr[i]; x.all += vt[i]; x.area += a / 1e8; x.counties[u.county[i]] += p; for (let g = 0; g < 7; g++) { x.vap[g] += u.vap[g][i]; x.tot[g] += u.pop[g][i] } }
    for (const o of split.values()) {
      const i = o.u, c = u.county[i], m = t[d[i]], got = new Set(); if (lo[i] < m.lo) m.lo = lo[i]; if (hi[i] > m.hi) { m.hi = hi[i]; m.top = i }
      for (let b = 0; b < o.n; b++) { const k = o.d[b], x = t[k], p = this.num(o, b), a = o.area[b], w = o.w[b]; got.add(k); x.lift += avg[i] * a; x.steep += slope[i] * a; x.pop += p; x.dem += vd[i] * w; x.rep += vr[i] * w; x.all += vt[i] * w; x.area += a / 1e8; x.counties[c] += p; for (let g = 0; g < 7; g++) { x.tot[g] += o.people(b, g); x.vap[g] += o.people(b, 7 + g) } } for (const k of got) t[k].num++
    }
    const b = u.borders, cut = split.size > 0; for (let i = 0; i < b.length; i += 3) { if (cut && (mark[b[i]] || b[i + 1] >= 0 && mark[b[i + 1]])) continue; const p = d[b[i]], q = b[i + 1] < 0 ? -1 : d[b[i + 1]]; if (p !== q) { const m = b[i + 2] / 1e5; t[p].edge += m; if (q >= 0) t[q].edge += m } }
    const want = new Set([...(changed ?? t.keys())].filter(k => k && t[k].num)); for (const k of changed ?? t.keys()) if (!t[k]?.num) this.round.delete(k)
    const pts = new Map([...want].map(k => [k, { x: new Int32Array(4096), y: new Int32Array(4096), n: 0 }])), add = (k, s, a) => { const o = pts.get(k); if (!o) return; const from = s.off[a], m = s.off[a + 1] - from; if (o.n + m > o.x.length) for (const j of ['x', 'y']) { const w = new Int32Array(Math.max(o.x.length * 2, o.n + m)); w.set(o[j]); o['_' + j] = w } if (o._x) { o.x = o._x; o.y = o._y; o._x = o._y = null } for (let i = 0; i < m; i++) { o.x[o.n + i] = s.x[from + i]; o.y[o.n + i] = s.y[from + i] } o.n += m }
    if (want.size) { const { right, left } = L.t; for (let a = 0; a < right.length; a++) { const r = right[a], l = left[a]; if (cut && (mark[r] || l >= 0 && mark[l])) continue; const p = d[r], q = l < 0 ? -1 : d[l]; if (p !== q) { add(p, L.t, a); add(q, L.t, a) } } }
    for (const o of split.values()) for (const e of o.E) { if (e.q < 0 && e.v >= 0 && mark[e.v] && e.v < o.u) continue; const p = o.d[e.p], q = e.q >= 0 ? o.d[e.q] : e.v < 0 ? -1 : this.of(e.v, e.g); if (p === q) continue; const m = e.len / 1e5; t[p].edge += m; add(p, o.t, e.a); if (q >= 0) { t[q].edge += m; add(q, o.t, e.a) } }
    for (const [k, o] of pts) this.round.set(k, around(o.x, o.y, o.n))
    t.forEach((x, k) => { const a = x.area * 1e8 || 1; x.lift /= a; x.steep /= a * 10; const fair = this.fair(k); x.off = (x.pop - fair) / fair; x.m = gap(x.dem, x.rep, x.all); x.reock = k && x.num ? Score.reock(x.area, this.round.get(k)) : 0; x.polsby = x.edge ? Score.polsbyPopper(x.area, x.edge) : 0; x.split = x.counties.reduce((s, c, i) => s + (c > 0 && c < this.countyPop[i]), 0) })
    return this.t = t
  }
  get countyPop() { return this.cp ??= this.L.byCounty.map(l => l.reduce((s, i) => s + this.pops[i], 0)) }
  // Adds up any list with one number for each precinct, district by district. A split precinct gives each block its share.
  tally(a) { const { L, d, mark, split } = this, o = new Float64Array(this.n + 1); for (let i = 0; i < L.n; i++) if (!mark[i]) o[d[i]] += a[i]; for (const s of split.values()) for (let b = 0; b < s.n; b++) o[s.d[b]] += a[s.u] * s.w[b]; return o }
  statewide() { const t = this.t, s = k => t.reduce((a, x) => a + x[k], 0); return { dem: s('dem'), rep: s('rep'), v: s('dem') / (s('dem') + s('rep')), vap: [0, 1, 2, 3, 4, 5, 6].map(g => t.reduce((a, x) => a + x.vap[g], 0)) } }
  scores() {
    const d = this.t.slice(1); if (d.some(x => !(x.dem + x.rep))) return null
    const w = this.statewide(), mean = f => d.reduce((a, x) => a + f(x), 0) / d.length
    const r = Score.fiveRatings({ statewide: w.v, shares: d.map(x => x.dem / (x.dem + x.rep)), groupsStatewide: shares(w.vap), groupsByDistrict: d.map(x => shares(x.vap)), avgReock: mean(x => x.reock), avgPolsby: mean(x => x.polsby), peopleByCounty: d.map(x => x.counties) })
    return r
  }
  pvi() {   // the average of the last two presidential votes in the file, next to the whole country's
    const A = this.L.u.votes['16_PRES'], B = this.L.u.votes['20_PRES']; if (!A || !B) return null; const s = [A[0], A[1], B[0], B[1]].map(v => this.tally(v)); return Array.from({ length: this.n + 1 }, (_, k) => lean(s.map(v => v[k])))
  }
  splits() { const C = this.L.u.counties.length; let n = 0, pieces = 0; for (let c = 0; c < C; c++) { const k = this.t.slice(1).filter(x => x.counties[c] > 0).length; if (k > 1) { n++; pieces += k } } return { n, pieces } }
  // For walking from place to place, a whole precinct is one spot and a split one is as many as it has blocks (numbered after the precincts)
  *beside(i) {
    const { L, split } = this; if (i < L.n) { for (const v of L.near[i]) { const o = split.get(v); if (!o) yield v; else for (const b of o.to.get(i) ?? []) yield L.n + o.first + b } return }
    const g = i - L.n, o = split.get(L.bk.of(g)); for (const [v, h] of o.next[g - o.first]) { if (v === o.u) yield L.n + h; else { const s = split.get(v); if (!s) yield v; else if (h >= 0) yield L.n + h; else for (const b of s.to.get(o.u) ?? []) yield L.n + s.first + b } }
  }
  is(i) { const { L } = this; return i < L.n ? this.d[i] : this.of(L.bk.of(i - L.n), i - L.n) }
  home(i) { return i < this.L.n ? i : this.L.bk.of(i - this.L.n) }
  wet(i) { const { L } = this; if (i < L.n) return (L.wet ??= new Set(L.u.wet ?? [])).has(i); const g = i - L.n, o = this.split.get(L.bk.of(g)), b = g - o.first; return o.water[b] === 1 && !o.pop(b) }
  spots(k) { const { L, d, mark, split } = this, l = []; for (let i = 0; i < L.n; i++) if (!mark[i] && d[i] === k) l.push(i); for (const o of split.values()) for (let b = 0; b < o.n; b++) if (o.d[b] === k) l.push(L.n + o.first + b); return l }
  parts(k) { const { L, d, mark, split } = this, seen = new Uint8Array(L.n), out = []; if (!split.size) { for (let i = 0; i < L.n; i++) if (d[i] === k && !seen[i]) { const q = [i]; seen[i] = 1; for (let j = 0; j < q.length; j++) for (const x of L.near[q[j]]) if (!seen[x] && d[x] === k) { seen[x] = 1; q.push(x) } out.push(q) } return out.sort((a, b) => b.length - a.length) } void mark
    const left = new Set(this.spots(k)); while (left.size) { const q = [left.values().next().value]; left.delete(q[0]); for (let j = 0; j < q.length; j++) for (const x of this.beside(q[j])) if (left.delete(x)) q.push(x); out.push(q) } return out.sort((a, b) => b.length - a.length)
  }
  check() {
    const { L, n, d, mark, split } = this, loose = [], broken = [], holes = [], strays = []; for (let i = 0; i < L.n; i++) if (!d[i] && !mark[i]) loose.push(i); for (const o of split.values()) for (let b = 0; b < o.n; b++) if (!o.d[b]) loose.push(L.n + o.first + b)
    for (let k = 1; k <= n; k++) {
      const p = this.parts(k); if (!p.length) continue
      // A district may reach across water to another island, but its land on any one island has to connect
      const on = new Set(), isle = q => L.isle[this.home(q[0])], cut = p.filter(q => (on.has(isle(q)) || !on.add(isle(q))) && !q.every(i => this.wet(i)));   // open water with nobody on it can't be cut off
      if (cut.length) broken.push([k, cut])
      const round = new Set(); let out = false; for (const i of p.flat()) { if (L.edge[this.home(i)]) out = true; if (split.size) { for (const x of this.beside(i)) if (this.is(x) !== k) round.add(this.is(x)) } else for (const x of L.near[i]) if (d[x] !== k) round.add(d[x]) } if (!out && round.size === 1 && !round.has(0)) holes.push(k)
    }
    for (let i = 0; i < L.n; i++) { if (mark[i]) continue; const l = split.size ? [...this.beside(i)] : L.near[i], of = x => split.size ? this.is(x) : d[x]; if (!l.length || l.some(x => of(x) === d[i] && d[i])) continue; const a = of(l[0]); if (a && a !== d[i] && l.every(x => of(x) === a)) strays.push([i, a]) }
    const full = this.t.slice(1).filter(x => x.num), pops = this.t.map((x, k) => x.pop / (this.seats?.[k - 1] ?? 1)).filter((_, k) => k && this.t[k].num), range = full.length > 1 ? (Math.max(...pops) - Math.min(...pops)) / this.ideal : 0
    return { loose, broken, holes, strays, range, empty: n - full.length }
  }
}
// Dave's uses the same yardstick: the country voted 51.54% Democratic, on average, in 2016 and 2020
// A real map with its loose bits handed to a neighbor. The law draws by the block, so a district can hang together there and still come apart in whole precincts
export function mend(L, a, n) {
  for (let i = 0; i < 4; i++) { const p = new Plan(L, n, Uint16Array.from(a)); p.count(); const l = p.check().broken; if (!l.length) break; for (const [k, bits] of l) for (const q of bits) for (const u of q) { const v = L.near[u].find(v => a[v] !== k); if (v !== undefined) a[u] = a[v] } }
  return a
}
export const lean = ([a, b, c, d]) => a + b && c + d ? (a / (a + b) + c / (c + d)) * 50 - 51.54 : null
export const pviText = v => v === null || v === undefined ? '\u2013' : Math.abs(v) < .5 ? 'Even' : `${v > 0 ? 'D' : 'R'}+${Math.round(Math.abs(v))}`
const parts = k => k.slice(4).split('+')
// November 2026, for every state. A precinct whose own count is out has it. The rest, marked in L.guess, are estimates that add up to the county's real result (how, and how close they come: data/LICENSE.md).
// In Virginia and North Carolina every number is a real count. There L.moved marks the precincts whose lines have changed since 2020, where each new precinct's count is shared among the old ones it covers. L.est lists the races a state's file leaves out
export const FRESH = Object.keys(STATES), newest = k => typeof k === 'string' && /(^|\+|:)26_/.test(k)
function fresh(L, r) { if (r?.n !== L.n) return; L.u.votes = { ...L.u.votes, ...r.votes }; const g = Uint8Array.from(unrle(r.g)); if (r.real === undefined) { const t = Object.values(r.votes)[0][2]; let a = 0, b = 0; t.forEach((v, i) => { b += v; if (!g[i]) a += v }); r.real = a / (b || 1) } L.real = r.real; L.est = r.est ?? []; L.fit = r.fit ?? 0; L[r.fit === undefined ? 'guess' : 'moved'] = g }
const own = (L, i) => i < L.n ? i : L.bk?.of(i - L.n), part = (L, k) => L.est?.includes(k) ? 0 : L.real
export const guessed = (L, i, k) => newest(k) && (!!L.est?.includes(k) || !!L.guess?.[own(L, i)]), fitted = (L, i, k) => newest(k) && !!L.moved?.[own(L, i)], aside = (L, i, k) => guessed(L, i, k) ? ' (estimate)' : fitted(L, i, k) ? ' (fitted)' : ''
// How much of it is counted, beside its name in a list, and after its name anywhere else
export const howReal = (L, k) => !newest(k) || !(part(L, k) < .995) ? '' : k.startsWith('mix:') || part(L, k) >= .005 ? `${Math.round(part(L, k) * 100)}% real counts` : 'estimate'
export const voteSaid = (L, k) => `${voteName(k)}${{ '': '', estimate: ' (estimate)' }[howReal(L, k)] ?? ' (part estimate)'}`
export const late = k => typeof k === 'string' && (k.startsWith('mix:') ? parts(k) : [k]).some(x => +x.slice(0, 2) > 21)   // challenges keep to the votes they were solved with
// Votes from 2022 on sit in files of their own, with their own terms (see hub.js). recent: is this one of them, or a blend with one in it?
export const recent = k => typeof k === 'string' && (k.startsWith('mix:') ? parts(k) : [k]).some(x => /^(\d\d-)?2[2-5]_/.test(x))
export async function newer(L) { if (L.newer || MORE[L.st]) { L.newer = true; return } let r = await load(`data/recent/${L.st}.json`); if (r.box) r = await (await import('./lock.js')).unseal(r.box); if (r.n !== L.n) throw Error('these do not match'); Object.assign(L.u.votes, r.votes); L.newer = true }
// Newest first, blends ahead of single races, and the big offices ahead of the rest
const RANK = ['COMP', 'PRES', 'SEN', 'GOV', 'CONG']
export const inOrder = l => { const y = k => +k.split('_')[0].slice(-2), r = k => { const i = RANK.indexOf(k.split('_').slice(1).join('_')); return i < 0 ? 9 : i }; return l.map((k, i) => [k, i]).sort(([a, i], [b, j]) => y(b) - y(a) || r(a) - r(b) || i - j).map(x => x[0]) }
export const hasVote = (L, k) => typeof k === 'string' && (k.startsWith('mix:') ? parts(k).every(x => L.u.votes[x]) : !!L.u.votes[k])
export const pickVote = L => ['16-20_COMP', '20_PRES'].find(k => L.u.votes[k]) ?? Object.keys(L.u.votes)[0]
const moved = new Map()
function mixed(L, key) {   // his own blend: every election counts the same, however many people voted
  const k = L.st + key; if (moved.has(k)) return moved.get(k)
  const l = parts(key).map(x => L.u.votes[x]), all = l.map(v => v[0].reduce((a, b) => a + b, 0) + v[1].reduce((a, b) => a + b, 0)), mid = all.reduce((a, b) => a + b, 0) / l.length
  const out = [0, 1, 2].map(j => Array.from({ length: L.n }, (_, i) => l.reduce((a, v, e) => a + v[j][i] * mid / all[e], 0) / l.length)); moved.set(k, out); return out
}
// The lead, out of the two parties' votes or, if he prefers, out of every vote
export const gap = (d, r, all) => { const t = S.set.two === 'all' && all > d + r ? all : d + r; return t ? (d - r) / t * 100 : 0 }
export function votesOf(L, key, shift) {
  const v = key.startsWith('mix:') ? mixed(L, key) : L.u.votes[key]; if (!shift) return v
  const k = L.st + key + shift; if (!moved.has(k)) { if (moved.size > 8) moved.clear(); const a = v[0].map((d, i) => { const t = d + v[1][i]; return t ? Math.max(0, Math.min(t, d + t * shift / 200)) : 0 }); moved.set(k, [a, v[0].map((d, i) => d + v[1][i] - a[i]), v[2]]) } return moved.get(k)
}
const OFFICE = { PRES: 'President', SEN: 'US Senate', GOV: 'Governor', LTG: 'Lt. Governor', AG: 'Attorney General', CONG: 'US House', COMP: 'blend', SOS: 'Secretary of State', TREAS: 'Treasurer', AUD: 'Auditor', SEN_ROFF: 'US Senate runoff', SEN_SPEC: 'US Senate special', AG_ROFF: 'Attorney General runoff', CMPTR: 'Comptroller', PUBLND: 'Lands Commissioner', SCC: 'Chief Justice', ...Object.fromEntries([1, 2, 3, 5, 6].map(n => ['SC' + n, `Supreme Court ${n}`])) }
export const voteParts = k => k.startsWith('mix:') ? parts(k).map(voteName).join(', ') : ''
export const voteName = k => { if (duo.votes[k]) return duo.votes[k]; if (k.startsWith('mix:')) return `Your blend of ${parts(k).length}`; const [y, ...r] = k.split('_'), o = r.join('_'); return o === 'COMP' ? `20${y.replace('-', '\u201320')} blend` : `20${y} ${OFFICE[o] ?? r.join(' ').toLowerCase()}` }
export { Score }
