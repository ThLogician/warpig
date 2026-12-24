// The spare for Streets, used by the map worker when OpenFreeMap doesn't answer: any street tiles already kept on this computer, and everywhere else
// the main roads from the Census Bureau with WarPig's own water and towns. The layers have OpenFreeMap's names, so the map looks the same, only plainer.
import { Out, EXT, zig } from './mvt.js'
const BASE = new URL('../data/', import.meta.url), KIND = ['motorway', 'primary', 'secondary', 'tertiary'], NET = [0, 'us-interstate', 'us-highway', 'us-state'], SEEN = [5, 6, 8, 9], SIGN = [0, 7, 9, 11], PLACE = ['city', 'city', 'town', 'town', 'village'], RANK = [4, 8, 10, 14, 18], M = 80 / EXT
const mx = x => x / 360 + .5, my = y => (1 - Math.asinh(Math.tan(y * Math.PI / 180)) / Math.PI) / 2, json = async p => { const r = await fetch(new URL(p, BASE)); if (!r.ok) throw Error(`${p} ${r.status}`); return r.json() }

// ---- a state's roads: every line's points on the map, how much each point matters, and the box around it ----
async function lines(st) {
  const r = await fetch(new URL(`roads/${st}.bin`, BASE)); if (!r.ok) throw Error(`roads ${r.status}`)
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), n = new DataView(b.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); let p = 4 + n
  const int = () => { let v = 0, m = 1, c; do { c = b[p++]; v += (c & 127) * m; m *= 128 } while (c > 127); return v }, step = () => { const v = int(); return v % 2 ? -(v + 1) / 2 : v / 2 }
  const X = new Float64Array(h.points), Y = new Float64Array(h.points), W = new Float32Array(h.points), off = new Int32Array(h.lines + 1), road = new Int32Array(h.lines), box = new Float64Array(h.lines * 4); let k = 0, x = 0, y = 0, q = 0
  for (let l = 0; l < h.lines; l++) { road[l] = k += int(); let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (let i = int(); i--; q++) { const a = X[q] = mx((x += step()) / 1e5), c = Y[q] = my((y += step()) / 1e5); if (a < x0) x0 = a; if (a > x1) x1 = a; if (c < y0) y0 = c; if (c > y1) y1 = c } off[l + 1] = q; box.set([x0, y0, x1, y1], l * 4); weigh(X, Y, W, off[l], q - 1) }
  return { X, Y, W, off, road, box, of: h.roads, n: h.lines }
}
function weigh(X, Y, W, s, e) {   // far-out views skip the points nobody could see
  W[s] = W[e] = 9; const todo = [s, e]
  while (todo.length) {
    const b = todo.pop(), a = todo.pop(); if (b - a < 2) continue; const ux = X[b] - X[a], uy = Y[b] - Y[a], uu = ux * ux + uy * uy; let m = -1, at = 0
    for (let i = a + 1; i < b; i++) { let wx = X[i] - X[a], wy = Y[i] - Y[a], r = uu > 0 ? (wx * ux + wy * uy) / uu : 0; r = r < 0 ? 0 : r > 1 ? 1 : r; wx -= r * ux; wy -= r * uy; const d = wx * wx + wy * wy; if (d > m) { m = d; at = i } }
    W[at] = Math.min(W[a], W[b], Math.sqrt(m)); todo.push(a, at, at, b)
  }
}
const open = async st => { const [r, w, t] = await Promise.all([lines(st), json(`water/${st}.json`).catch(() => ({ p: [], l: [], q: 1 })), json('towns.json').catch(() => ({}))]), un = l => { const o = []; let x = 0, y = 0; for (let i = 0; i < l.length; i += 2) o.push(mx((x += l[i]) / w.q), my((y += l[i + 1]) / w.q)); return o }; return { r, lakes: w.p.map(p => p.map(un)), rivers: w.l.map(([n, l]) => [n, un(l)]), towns: t[st] ?? [] } }
const states = new Map(), state = st => { let s = states.get(st); if (!s) { s = open(st); s.catch(() => states.delete(st)); states.set(st, s); if (states.size > 2) states.delete(states.keys().next().value) } return s }

// ---- writing a layer: shapes with words attached ----
const utf = new TextEncoder()
class Layer {
  constructor(name) { this.name = name; this.body = new Out(4096); this.keys = new Map(); this.vals = new Map() }
  add(type, cmd, about) {
    if (!cmd.length) return; const f = new Out(cmd.length * 3 + 64), g = new Out(cmd.length * 3 + 8), t = new Out(32), at = (m, k) => { let i = m.get(k); if (i === undefined) m.set(k, i = m.size); return i }
    for (const [k, v] of Object.entries(about)) if (v !== '' && v !== undefined) { t.int(at(this.keys, k)); t.int(at(this.vals, v)) } for (const c of cmd) g.int(c); f.part(2, t); f.int(24); f.int(type); f.part(4, g); this.body.part(2, f)
  }
  into(tile) {
    if (!this.body.n) return; const l = new Out(this.body.n + 256), word = (tag, s) => { const b = utf.encode(s); l.int(tag << 3 | 2); l.int(b.length); l.room(b.length); l.b.set(b, l.n); l.n += b.length }; l.int(120); l.int(2); word(1, this.name); l.add(this.body); for (const k of this.keys.keys()) word(3, k)
    for (const v of this.vals.keys()) { const m = new Out(64); if (typeof v === 'number') { m.int(40); m.int(v) } else { const b = utf.encode(v); m.int(10); m.int(b.length); m.room(b.length); m.b.set(b, m.n); m.n += b.length } l.part(4, m) } l.int(40); l.int(EXT); tile.part(3, l)
  }
}
// A pen that draws in tile steps. line: cut where it leaves the tile. ring: a shape's edge, cut to the tile and turned the right way round
function pen(z, x, y) {
  const k = EXT * 2 ** z, dx = x * EXT, dy = y * EXT, LO = -80, HI = EXT + 80; let cmd = [], px = 0, py = 0
  const line = pts => {
    let ax = 0, ay = 0, on = 0, head = 0, n = 0, first = true, wx = 0, wy = 0; const stop = () => { if (!on) return; on = 0; if (n) cmd[head] = n << 3 | 2; else { cmd.length = head - 3; px = wx; py = wy } }, to = (a, b) => { const X = Math.round(a), Y = Math.round(b); if (X === px && Y === py) return; cmd.push(zig(X - px), zig(Y - py)); px = X; py = Y; n++ }, begin = (a, b) => { wx = px; wy = py; const X = Math.round(a), Y = Math.round(b); cmd.push(9, zig(X - px), zig(Y - py)); px = X; py = Y; head = cmd.length; cmd.push(0); n = 0; on = 1 }
    pts((mx, my) => {
      const bx = mx * k - dx, by = my * k - dy
      if (!first) { const ux = bx - ax, uy = by - ay; let t0 = 0, t1 = 1; const edge = (p, q) => { if (p === 0) return q >= 0; const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r } else { if (r < t0) return false; if (r < t1) t1 = r } return true }; if (edge(-ux, ax - LO) && edge(ux, HI - ax) && edge(-uy, ay - LO) && edge(uy, HI - ay) && t0 < t1) { if (!on) begin(ax + ux * t0, ay + uy * t0); to(ax + ux * t1, ay + uy * t1); if (t1 < 1) stop() } else stop() }
      ax = bx; ay = by; first = false
    }); stop()
  }
  const cut = (l, axis, edge, over) => { const o = [], v = i => l[i + axis], ins = w => over ? w <= edge : w >= edge; for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) { const a = v(j), b = v(i); if (ins(a) !== ins(b)) { const r = (edge - a) / (b - a); o.push(axis ? l[j] + (l[i] - l[j]) * r : edge, axis ? edge : l[j + 1] + (l[i + 1] - l[j + 1]) * r) } if (ins(b)) o.push(l[i], l[i + 1]) } return o }
  const ring = (pts, hole) => {
    let l = pts.map((v, i) => v * k - (i & 1 ? dy : dx)); for (const [a, e, o] of [[0, LO, 0], [0, HI, 1], [1, LO, 0], [1, HI, 1]]) if (!(l = cut(l, a, e, o)).length) return false
    const r = []; for (let i = 0; i < l.length; i += 2) { const X = Math.round(l[i]), Y = Math.round(l[i + 1]); if (X !== r.at(-2) || Y !== r.at(-1)) r.push(X, Y) } if (r.length > 2 && r[0] === r.at(-2) && r[1] === r.at(-1)) r.length -= 2; let area = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) area += r[j] * r[i + 1] - r[i] * r[j + 1]
    if (r.length < 6 || !area) return false; if (area > 0 === hole) { const q = []; for (let i = r.length - 2; i >= 0; i -= 2) q.push(r[i], r[i + 1]); r.splice(0, r.length, ...q) }
    cmd.push(9, zig(r[0] - px), zig(r[1] - py), (r.length / 2 - 1) << 3 | 2); px = r[0]; py = r[1]; for (let i = 2; i < r.length; i += 2) { cmd.push(zig(r[i] - px), zig(r[i + 1] - py)); px = r[i]; py = r[i + 1] } cmd.push(15); return true
  }
  const dot = (mx, my) => { const X = Math.round(mx * k - dx), Y = Math.round(my * k - dy); if (X < 0 || Y < 0 || X >= EXT || Y >= EXT) return; cmd.push(9, zig(X), zig(Y)) }
  return { line, ring, dot, take: () => { const c = cmd; cmd = []; px = py = 0; return c } }
}

export async function tile(st, z, x, y) {
  const kept = await self.caches?.open('streets').then(c => c.match(`https://tiles.openfreemap.org/planet/${z}/${x}/${y}`)).catch(() => null); if (kept) return new Uint8Array(await kept.arrayBuffer())
  const { r, lakes, rivers, towns } = await state(st), S = 2 ** z, q = [(x - M) / S, (y - M) / S, (x + 1 + M) / S, (y + 1 + M) / S], tol = (z >= 14 ? .4 : 1.6) / 512 / S, out = new Out(), P = pen(z, x, y), roads = new Layer('transportation'), names = new Layer('transportation_name'), water = new Layer('water'), flow = new Layer('waterway'), place = new Layer('place')
  for (const [o, ...holes] of lakes) if (P.ring(o, false)) { for (const h of holes) P.ring(h, true); water.add(3, P.take(), { class: 'lake' }) } else P.take()
  if (z > 7) for (const [name, l] of rivers) { P.line(to => { for (let i = 0; i < l.length; i += 2) to(l[i], l[i + 1]) }); flow.add(2, P.take(), { class: 'river', name }) }
  const near = [[], [], [], []]; for (let l = 0; l < r.n; l++) { const [c] = r.of[r.road[l]], b = l * 4; if (z >= SEEN[c] && r.box[b] <= q[2] && r.box[b + 2] >= q[0] && r.box[b + 1] <= q[3] && r.box[b + 3] >= q[1]) near[c].push(l) }
  const run = l => P.line(to => { for (let i = r.off[l]; i < r.off[l + 1]; i++) if (r.W[i] >= tol) to(r.X[i], r.Y[i]) })
  near.forEach((l, c) => { for (const i of l) run(i); roads.add(2, P.take(), { class: KIND[c] }); for (const i of l) { const [, net, ref, name] = r.of[r.road[i]], sign = net && z >= SIGN[net]; if (sign || name && z > 11) { run(i); names.add(2, P.take(), { class: KIND[c], name: z > 11 ? name : '', ...(sign ? { ref, ref_length: ref.length, network: NET[net] } : {}) }) } } })
  for (const [name, a, b, l] of towns) { P.dot(mx(a / 1e3), my(b / 1e3)); place.add(1, P.take(), { class: PLACE[l], name, rank: RANK[l] }) }
  for (const l of [water, flow, roads, names, place]) l.into(out); return out.b.slice(0, out.n)
}
