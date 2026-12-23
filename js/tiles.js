// The map worker. Opens a state's packed shapes and cuts them into map tiles on request: precincts, census blocks and district lines.
import { prime, open } from './pack.js'
import { trace, sorted, chain, startOf, endOf } from './shape.js'
const BASE = new URL('../data/', import.meta.url), EXT = 4096, FINE = 12, once = f => { let p; return () => p ??= f().catch(e => { p = null; throw e }) }
const bytes = async path => { const r = await fetch(new URL(path, BASE)); if (!r.ok) throw Error(`${path} ${r.status}`); return new Uint8Array(await r.arrayBuffer()) }
const odds = once(async () => prime(new Uint8Array(await new Response(new Blob([await bytes('odds.bin')]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())))

// ---- a state ----
const states = new Map()
function state(st) { let s = states.get(st); if (!s) { s = { st, chunks: new Map(), base: once(async () => { await odds(); return plan(open(await bytes(`shapes/${st}.bin`), false)) }), index: once(async () => JSON.parse(new TextDecoder().decode(await bytes(`blocks/${st}/i.json`)))), place: null, d: null, split: new Map(), chain: null, chains: new Map(), turn: 0, few: new Map(), from: new Map() }; states.set(st, s); if (states.size > 3) states.delete(states.keys().next().value) } return s }
async function ground(s) {   // which file, county and block numbers each precinct has
  if (s.info) return s.info; const j = await s.index(), n = j.per.length, file = new Int32Array(n), first = new Int32Array(n), county = new Int32Array(n), starts = []; let at = 0; const order = []
  j.chunks.forEach((l, c) => { starts.push(at); for (const u of l) { file[u] = c; first[u] = at; county[u] = j.co[c]; at += j.per[u]; order.push(u) } }); starts.push(at)
  const firsts = Int32Array.from(order, u => first[u]), of = g => { let a = 0, b = order.length - 1; while (a < b) { const m = a + b + 1 >> 1; firsts[m] <= g ? a = m : b = m - 1 } return order[a] }
  const box = j.box.map(([x0, y0, x1, y1]) => [mx(x0), my(y1), mx(x1), my(y0)]); return s.info = { j, file, first, county, starts, of, box, per: j.per }
}
const no = (m, f) => m.glob ? m.glob[f] : m.first + f   // a block's number in the whole state
// The precincts one real map splits, in a file of their own: enough to draw its lines from afar
function few(s, key, units) {
  let p = s.few.get(key); if (p) return p
  p = (async () => {
    await odds(); const g = await ground(s), t = open(await bytes(`cuts/${s.st}-${key}.bin`), true); t.units = units.sort((a, b) => g.first[a] - g.first[b]); t.unit = new Int32Array(t.n); t.glob = new Int32Array(t.n); t.first = key
    let k = 0; t.units.forEach((u, i) => { for (let b = 0; b < g.per[u]; b++, k++) { t.unit[k] = i; t.glob[k] = g.first[u] + b } }); if (k !== t.n) throw Error('these do not match'); for (const u of t.units) if (!s.from.has(u)) s.from.set(u, t); return t
  })(); p.catch(() => s.few.delete(key)); s.few.set(key, p); return p
}
async function read(s, c) { await odds(); const g = await ground(s), t = open(await bytes(`blocks/${s.st}/${c}.bin`), true), units = g.j.chunks[c], unit = new Int32Array(t.n); let k = 0; units.forEach((u, i) => { unit.fill(i, k, k += g.per[u]) }); t.units = units; t.unit = unit; t.first = g.starts[c]; return t }
async function chunk(s, c) {
  let p = s.chunks.get(c); if (p) { s.chunks.delete(c); s.chunks.set(c, p); return p }
  p = (async () => {
    const t = plan(await read(s, c)); t.whole = trace(t, f => t.unit[f], t.units.length); t.whole.mx = t.mx; t.whole.my = t.my; t.whole.imp = t.imp; t.whole.ab = t.ab; boxes(t.whole); return t
  })(); p.catch(() => s.chunks.delete(c)); s.chunks.set(c, p); if (s.chunks.size > 36) s.chunks.delete(s.chunks.keys().next().value); return p
}

// ---- getting shapes ready to cut ----
const mx = x => x * 1e-5 / 360 + .5, my = y => (1 - Math.asinh(Math.tan(y * 1e-5 * Math.PI / 180)) / Math.PI) / 2
function boxes(t) { const b = t.fb = new Float64Array(t.n * 4); for (let f = 0; f < t.n; f++) { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (let q = t.ring[t.face[f]]; q < t.ring[t.face[f + 1]]; q++) { const a = (t.ref[q] < 0 ? ~t.ref[q] : t.ref[q]) * 4; if (t.ab[a] < x0) x0 = t.ab[a]; if (t.ab[a + 1] < y0) y0 = t.ab[a + 1]; if (t.ab[a + 2] > x1) x1 = t.ab[a + 2]; if (t.ab[a + 3] > y1) y1 = t.ab[a + 3] } b[f * 4] = x0; b[f * 4 + 1] = y0; b[f * 4 + 2] = x1; b[f * 4 + 3] = y1 } sorted(t); return t }
function plan(t) {   // map position of every point, and how much it matters: far-out views skip points nobody could see
  const n = t.x.length, X = t.mx = new Float64Array(n), Y = t.my = new Float64Array(n), W = t.imp = new Float32Array(n), nA = t.right.length, ab = t.ab = new Float64Array(nA * 4), S = new Int32Array(4096)
  for (let i = 0; i < n; i++) { X[i] = mx(t.x[i]); Y[i] = my(t.y[i]) }
  for (let a = 0; a < nA; a++) {
    const s = t.off[a], e = t.off[a + 1] - 1; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (let i = s; i <= e; i++) { const p = X[i], q = Y[i]; if (p < x0) x0 = p; if (p > x1) x1 = p; if (q < y0) y0 = q; if (q > y1) y1 = q } ab[a * 4] = x0; ab[a * 4 + 1] = y0; ab[a * 4 + 2] = x1; ab[a * 4 + 3] = y1
    W[s] = W[e] = 9; let k = 0; const stack = S.length > (e - s) * 3 + 9 ? S : new Int32Array((e - s) * 3 + 9); stack[k++] = s; stack[k++] = e
    while (k) {
      const b = stack[--k], c = stack[--k]; if (b - c < 2) continue; const ax = X[c], ay = Y[c], ux = X[b] - ax, uy = Y[b] - ay, uu = ux * ux + uy * uy; let m = -1, at = 0
      for (let i = c + 1; i < b; i++) { let wx = X[i] - ax, wy = Y[i] - ay, r = uu > 0 ? (wx * ux + wy * uy) / uu : 0; r = r < 0 ? 0 : r > 1 ? 1 : r; wx -= r * ux; wy -= r * uy; const d = wx * wx + wy * wy; if (d > m) { m = d; at = i } }
      const cap = Math.min(W[c], W[b]); W[at] = Math.min(cap, Math.sqrt(m)); stack[k++] = c; stack[k++] = at; stack[k++] = at; stack[k++] = b
    }
  }
  return boxes(t)
}

// ---- writing tiles (Mapbox Vector Tile format) ----
class Out {
  constructor(n = 65536) { this.b = new Uint8Array(n); this.n = 0 }
  room(k) { if (this.n + k > this.b.length) { const b = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); b.set(this.b.subarray(0, this.n)); this.b = b } }
  int(v) { this.room(6); while (v > 127) { this.b[this.n++] = v % 128 | 128; v = Math.floor(v / 128) } this.b[this.n++] = v }
  text(tag, s) { this.int(tag << 3 | 2); this.int(s.length); this.room(s.length); for (let i = 0; i < s.length; i++) this.b[this.n++] = s.charCodeAt(i) }
  part(tag, o) { this.int(tag << 3 | 2); this.int(o.n); this.room(o.n); this.b.set(o.b.subarray(0, o.n), this.n); this.n += o.n }
}
let cmd = new Uint32Array(1 << 16), cn = 0, px = 0, py = 0
const say = v => { if (cn === cmd.length) { const c = new Uint32Array(cn * 2); c.set(cmd); cmd = c } cmd[cn++] = v }, zig = v => v < 0 ? -v * 2 - 1 : v * 2
const feature = (layer, id, type) => { const g = new Out(cn * 2 + 8), f = new Out(cn * 2 + 32); for (let i = 0; i < cn; i++) g.int(cmd[i]); if (id >= 0) { f.int(8); f.int(id) } f.int(24); f.int(type); f.part(4, g); layer.part(2, f) }
const layer = (tile, name, body) => { if (!body.n) return; const l = new Out(body.n + 64); l.int(120); l.int(2); l.text(1, name); l.room(body.n); l.b.set(body.b.subarray(0, body.n), l.n); l.n += body.n; l.int(40); l.int(EXT); tile.part(3, l) }
let A = new Float64Array(1 << 14), B = new Float64Array(1 << 14), an = 0
const push = (x, y) => { if (an + 2 > A.length) { const c = new Float64Array(A.length * 2); c.set(A); A = c } A[an++] = x; A[an++] = y }
const BUF = 80, LO = -BUF, HI = EXT + BUF
function cut(axis, edge, over) {   // keep the part of the ring in A on one side of a line
  if (B.length < an * 2 + 8) B = new Float64Array(an * 2 + 4096); let n = 0, ox = A[an - 2], oy = A[an - 1]; const v0 = axis ? oy : ox; let was = over ? v0 <= edge : v0 >= edge
  for (let i = 0; i < an; i += 2) { const x = A[i], y = A[i + 1], v = axis ? y : x, now = over ? v <= edge : v >= edge; if (now !== was) { const o = axis ? oy : ox, r = (edge - o) / (v - o); B[n++] = axis ? ox + (x - ox) * r : edge; B[n++] = axis ? edge : oy + (y - oy) * r } if (now) { B[n++] = x; B[n++] = y } ox = x; oy = y; was = now }
  const s = A; A = B; B = s; an = n
}
function polygon(t, f, k, dx, dy, tol, inside) {   // one face, ready for a tile
  for (let q = t.face[f]; q < t.face[f + 1]; q++) {
    const r = t.order[q]; an = 0
    for (let j = t.ring[r]; j < t.ring[r + 1]; j++) { const v = t.ref[j], d = v < 0 ? -1 : 1, e = endOf(t, v); for (let i = startOf(t, v); i !== e; i += d) if (t.imp[i] >= tol) push(t.mx[i] * k - dx, t.my[i] * k - dy) }
    if (an < 6) continue; if (!inside) { cut(0, LO, 0); if (an) cut(0, HI, 1); if (an) cut(1, LO, 0); if (an) cut(1, HI, 1); if (an < 6) continue }
    const from = cn, sx = px, sy = py, X0 = Math.round(A[0]), Y0 = Math.round(A[1]); say(9); say(zig(X0 - px)); say(zig(Y0 - py)); const head = cn; say(0); let x = X0, y = Y0, n = 0
    for (let i = 2; i < an; i += 2) { const X = Math.round(A[i]), Y = Math.round(A[i + 1]); if (X === x && Y === y || i === an - 2 && X === X0 && Y === Y0) continue; say(zig(X - x)); say(zig(Y - y)); x = X; y = Y; n++ }
    if (n < 2) { cn = from; px = sx; py = sy; continue } cmd[head] = n << 3 | 2; say(15); px = x; py = y
  }
}
function line(t, refs, k, dx, dy, tol) {   // borders end to end, cut where they leave the tile
  let ax, ay, open = false, head = 0, n = 0, x = 0, y = 0; const stop = () => { if (open) { if (n) cmd[head] = n << 3 | 2; else { cn = head - 3; px = wasX; py = wasY } open = false } }; let wasX = 0, wasY = 0
  const to = (qx, qy) => { const X = Math.round(qx), Y = Math.round(qy); if (X === x && Y === y) return; say(zig(X - x)); say(zig(Y - y)); px = x = X; py = y = Y; n++ }, begin = (qx, qy) => { wasX = px; wasY = py; const X = Math.round(qx), Y = Math.round(qy); say(9); say(zig(X - px)); say(zig(Y - py)); px = x = X; py = y = Y; head = cn; say(0); n = 0; open = true }
  let first = true
  for (const v of refs) {
    const d = v < 0 ? -1 : 1, e = endOf(t, v)
    for (let i = startOf(t, v); ; i += d) {
      if (t.imp[i] >= tol || i === e) {
        const bx = t.mx[i] * k - dx, by = t.my[i] * k - dy
        if (!first && (bx !== ax || by !== ay)) {
          let t0 = 0, t1 = 1; const ux = bx - ax, uy = by - ay, edge = (p, q) => { if (p === 0) return q >= 0; const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r } else { if (r < t0) return false; if (r < t1) t1 = r } return true }
          if (edge(-ux, ax - LO) && edge(ux, HI - ax) && edge(-uy, ay - LO) && edge(uy, HI - ay) && t0 < t1) { if (!open) begin(ax + ux * t0, ay + uy * t0); to(ax + ux * t1, ay + uy * t1); if (t1 < 1) stop() } else stop()
        }
        ax = bx; ay = by; first = false
      }
      if (i === e) break
    }
  }
  stop()
}
const meets = (b, i, q) => b[i] <= q[2] && b[i + 2] >= q[0] && b[i + 1] <= q[3] && b[i + 3] >= q[1], within = (b, i, q) => b[i] >= q[0] && b[i + 2] <= q[2] && b[i + 1] >= q[1] && b[i + 3] <= q[3]
const frame = (z, x, y) => { const s = 2 ** z, m = BUF / EXT; return { k: EXT * s, dx: x * EXT, dy: y * EXT, tol: (z >= 14 ? .45 : 2.4) / EXT / s, q: [(x - m) / s, (y - m) / s, (x + 1 + m) / s, (y + 1 + m) / s] } }
function faces(body, t, v, id, pick) { for (let f = 0; f < t.n; f++) if (meets(t.fb, f * 4, v.q) && (!pick || pick(f))) { cn = px = py = 0; polygon(t, f, v.k, v.dx, v.dy, v.tol, within(t.fb, f * 4, v.q)); if (cn) feature(body, id(f), 3) } }
function lines(body, t, v, pick) { cn = px = py = 0; const nA = t.right.length; for (let a = 0; a < nA; a++) if (meets(t.ab, a * 4, v.q) && pick(a)) { line(t, [a], v.k, v.dx, v.dy, v.tol) } if (cn) feature(body, -1, 2) }

// ---- the three kinds of tile ----
const near = async (s, v) => { const g = await ground(s), l = []; g.box.forEach((b, c) => { if (b[0] <= v.q[2] && b[2] >= v.q[0] && b[1] <= v.q[3] && b[3] >= v.q[1]) l.push(c) }); return Promise.all(l.map(async c => [c, await chunk(s, c).catch(() => null)])) }
async function units(s, z, x, y) {   // precincts, with their borders sorted into plain ones, county lines and town limits
  const v = frame(z, x, y), out = new Out(), p = new Out(), l = new Out(), c = new Out(), t = new Out(), g = await ground(s)
  if (z < FINE) {
    const b = await s.base(), co = g.county, pl = s.place; faces(p, b, v, f => f); lines(l, b, v, a => b.left[a] >= 0 && co[b.left[a]] === co[b.right[a]]); lines(c, b, v, a => b.left[a] >= 0 && co[b.left[a]] !== co[b.right[a]]); if (pl) lines(t, b, v, a => b.left[a] >= 0 && pl[b.left[a]] !== pl[b.right[a]])
  } else for (const [k, m] of await near(s, v)) {
    if (!m) { const b = await s.base(), own = new Set(g.j.chunks[k]); faces(p, b, v, f => f, f => own.has(f)); lines(l, b, v, a => own.has(b.right[a])); continue }   // not on this computer yet: the plainer shapes
    const w = m.whole, co = g.county, home = co[m.units[0]], beyond = a => m.left[a] < -1 ? co[g.of(-2 - m.left[a])] : m.left[a] < 0 ? -1 : home
    faces(p, w, v, f => m.units[f]); lines(l, m, v, a => w.live[a] && beyond(a) === home); lines(c, m, v, a => { const o = beyond(a); return o >= 0 && o !== home }); lines(t, m, v, a => m.left[a] >= 0 && m.place[m.left[a]] !== m.place[m.right[a]])
  }
  layer(out, 'p', p); layer(out, 'l', l); layer(out, 'c', c); layer(out, 't', t); return out
}
async function blocks(s, z, x, y) {
  const v = frame(z, x, y), out = new Out(), b = new Out(), l = new Out(), w = new Out(); if (z < FINE) return out
  for (const [, m] of await near(s, v)) if (m) { faces(b, m, v, f => m.first + f); lines(l, m, v, a => !m.whole.live[a]); faces(w, m, v, () => -1, f => m.water[f]) }
  layer(out, 'b', b); layer(out, 'm', l); layer(out, 'w', w); return out
}
// Who is in which district: precincts by D, and the split ones block by block
const who = (s, g) => { const D = s.d, of = (u, k) => { const o = s.split.get(u); return o ? o.d[k - g.first[u]] : D[u] }; return { of, at: (m, f) => of(m.units[m.unit[f]], no(m, f)), side: (m, a, l) => { const f = l ? m.left[a] : m.right[a]; return f >= 0 ? of(m.units[m.unit[f]], no(m, f)) : f === -1 ? -1 : of(g.of(-2 - f), -2 - f) } } }
async function cuts(s, v, g) {   // files with a split precinct in this tile
  if (!s.split.size) return []; const b = await s.base(), files = new Set(), small = new Set(); for (const u of s.split.keys()) if (meets(b.fb, u * 4, v.q)) { const f = s.from.get(u); f ? small.add(f) : files.add(g.file[u]) } for (const f of small) if (!f.mx) plan(f); return [...small, ...(await Promise.all([...files].map(c => chunk(s, c).catch(() => null)))).filter(Boolean)]
}
const owns = (s, m) => u => { if (!s.split.has(u)) return false; const f = s.from.get(u); return m.glob ? f === m : !f }   // each split precinct is drawn from one file only
async function districts(s, z, x, y) {   // the lines between districts
  const v = frame(z, x, y), out = new Out(), body = new Out(), D = s.d; if (!D) return out; const g = await ground(s), W = who(s, g), t0 = s.turn
  let ready = []   // gather everything first: the drawing buffers are shared, so nothing may wait once drawing starts
  const draw = (t, l) => { for (const c of l) { let hit = false; for (const r of c) if (meets(t.ab, (r < 0 ? ~r : r) * 4, v.q)) { hit = true; break } if (hit) line(t, c, v.k, v.dx, v.dy, v.tol) } }
  if (z < FINE) {
    const b = await s.base(); if (!s.chain) { const l = []; for (let a = 0; a < b.right.length; a++) { const r = b.right[a], q = b.left[a]; if (s.split.has(r) || s.split.has(q)) continue; if (q < 0 || D[r] !== D[q]) l.push(a) } s.chain = chain(b, l) } ready.push([b, s.chain])
    for (const m of await cuts(s, v, g)) { if (s.turn !== t0) break; let c = s.chains.get(m.first); if (!c) { const l = [], own = owns(s, m); for (let a = 0; a < m.right.length; a++) { const r = own(m.units[m.unit[m.right[a]]]), q = m.left[a] >= 0 ? own(m.units[m.unit[m.left[a]]]) : m.left[a] < -1 && own(g.of(-2 - m.left[a])); if ((r || q) && W.side(m, a, 0) !== W.side(m, a, 1)) l.push(a) } s.chains.set(m.first, c = chain(m, l)) } ready.push([m, c]) }
  } else for (const [k, m] of await near(s, v)) {
    if (!m) { const b = await s.base(), own = new Set(g.j.chunks[k]), l = []; for (let a = 0; a < b.right.length; a++) if (own.has(b.right[a]) && (b.left[a] < 0 || D[b.right[a]] !== D[b.left[a]])) l.push(a); ready.push([b, chain(b, l)]); continue }
    const l = []; for (let a = 0; a < m.right.length; a++) if (meets(m.ab, a * 4, v.q) && W.side(m, a, 0) !== W.side(m, a, 1)) l.push(a); ready.push([m, chain(m, l)])
  }
  cn = px = py = 0; for (const [t, l] of ready) draw(t, l); if (cn) feature(body, -1, 2); layer(out, 'd', body); return out
}
async function seats(s, z, x, y) {   // the districts themselves, for coloring: every piece of land carries its district's number
  const v = frame(z, x, y), out = new Out(), body = new Out(), D = s.d; if (!D) return out; const g = await ground(s), W = who(s, g), cut = u => s.split.has(u), b = await s.base()
  const l = z < FINE ? (await cuts(s, v, g)).map(m => [0, m]) : await near(s, v); if (z < FINE) faces(body, b, v, f => D[f], f => !cut(f))
  for (const [k, m] of l) if (!m) { const own = new Set(g.j.chunks[k]); faces(body, b, v, f => D[f], f => own.has(f)) } else { if (z >= FINE) faces(body, m.whole, v, f => D[m.units[f]], f => !cut(m.units[f])); const own = z < FINE ? owns(s, m) : cut; faces(body, m, v, f => W.at(m, f), f => own(m.units[m.unit[f]])) }
  layer(out, 'a', body); return out
}

// ---- requests from the page ----
const copy = (t, own) => { const o = {}, move = []; for (const k of ['off', 'x', 'y', 'right', 'left', 'face', 'ring', 'ref', 'tract', 'block', 'place', 'water', 'people', 'unit']) if (t[k]) { o[k] = own ? t[k] : t[k].slice(); move.push(o[k].buffer) } o.n = t.n; if (t.first !== undefined) { o.first = t.first; o.units = t.units } return [o, move] }
const DO = {
  async tile({ kind, st, z, x, y }) { if (!/^[A-Z]{2}$/.test(st)) return [new ArrayBuffer(0)]; const o = await { u: units, b: blocks, d: districts, a: seats }[kind](state(st), z, x, y), b = o.b.slice(0, o.n).buffer; return [b, [b]] },
  async base({ st }) { return copy(await state(st).base()) },
  async index({ st }) { return [await state(st).index()] },
  async chunk({ st, c, soon }) { const s = state(st); return soon || s.chunks.has(c) ? copy(await chunk(s, c)) : copy(await read(s, c), true) },
  async few({ st, key, units, quiet }) { const t = await few(state(st), key, units); if (quiet) return [0]; const [o, move] = copy(t); o.units = t.units; o.glob = t.glob.slice(); move.push(o.glob.buffer); return [o, move] },
  async ids({ st }) { await odds(); const o = open(await bytes(`blocks/${st}/ids.bin`), 'ids'); return [o, [o.tract.buffer, o.block.buffer]] },
  async place({ st, place }) { state(st).place = place; return [0] },
  async assign({ st, d, split }) { const s = state(st); s.d = d; s.split = new Map(split.map(o => [o.u, o])); s.chain = null; s.chains = new Map(); s.turn++; return [0] },
}
onmessage = async ({ data: q }) => { try { const [out, move] = await DO[q.do](q); postMessage({ id: q.id, out }, move ?? []) } catch (e) { postMessage({ id: q.id, bad: String(e?.message ?? e) }) } }
