// Buildings for the 3D view: OpenStreetMap's, by way of OpenFreeMap's tiles, taken apart so that each one knows which precinct and block it stands in.
// Runs in the map worker. Finding the owner of a spot is the caller's job.
import { Out, EXT, layer, tagged, zig } from './mvt.js'
const FROM = 'https://tiles.openfreemap.org/planet', KEYS = ['h', 'b', 'a', 'r', 'u', 'g']   // top and bottom in meters, footprint in square meters, pitched roof, precinct, block
let home; const address = () => home ??= fetch(FROM).then(r => { if (!r.ok) throw Error('no buildings'); return r.json() }).then(j => j.tiles[0]).catch(e => { home = null; throw e })

// ---- reading one street tile: only its buildings ----
const int = c => { let r = 0, m = 1, v; do { v = c.b[c.i++]; r += (v & 127) * m; m *= 128 } while (v > 127); return r }
function each(b, i, e, f) { const c = { b, i }; while (c.i < e) { const t = int(c), k = Math.floor(t / 8), w = t & 7; if (w === 2) { const n = int(c), s = c.i; c.i += n; f(k, s, s + n) } else if (w === 0) f(k, int(c)); else { f(k, c.i); c.i += w === 1 ? 8 : 4 } } }
const word = (b, s, e) => { let t = ''; for (let i = s; i < e; i++) t += String.fromCharCode(b[i]); return t }
function value(b, s, e) { let v = 0; const d = new DataView(b.buffer, b.byteOffset); each(b, s, e, (k, x) => { v = k === 2 ? d.getFloat32(x, true) : k === 3 ? d.getFloat64(x, true) : k === 6 ? (x % 2 ? -(x + 1) / 2 : x / 2) : k === 4 || k === 5 || k === 7 ? x : v }); return v }
// Everything about a tile's buildings in flat lists. The tiles lump buildings of one height together, so each outer edge starts a new one
export function read(b, meter) {
  const T = { n: 0, h: [], b: [], a: [], r: [], x: [], y: [], ring: [0], first: [], p: [] }
  each(b, 0, b.length, (k, s, e) => {
    if (k !== 3) return; let name = '', size = EXT; const keys = [], vals = [], feats = []; each(b, s, e, (q, i, j) => { if (q === 1) name = word(b, i, j); else if (q === 2) feats.push(i, j); else if (q === 3) keys.push(word(b, i, j)); else if (q === 4) vals.push([i, j]); else if (q === 5) size = i }); if (name !== 'building') return
    const kh = keys.indexOf('render_height'), kb = keys.indexOf('render_min_height'), hide = keys.indexOf('hide_3d'), num = i => { const v = vals[i]; return typeof v === 'number' ? v : vals[i] = value(b, v[0], v[1]) }, z = EXT / size
    for (let f = 0; f < feats.length; f += 2) {
      let h = 5, low = 0, off = 0, g0 = 0, g1 = 0, type = 0; each(b, feats[f], feats[f + 1], (q, i, j) => { if (q === 2) { const c = { b, i }; while (c.i < j) { const a = int(c), v = int(c); if (a === kh) h = num(v); else if (a === kb) low = num(v); else if (a === hide) off = num(v) } } else if (q === 3) type = i; else if (q === 4) { g0 = i; g1 = j } }); if (type !== 3 || off || !(h > low)) continue
      const c = { b, i: g0 }; let x = 0, y = 0, n0 = T.p.length, open = -1; const zag = v => v % 2 ? -(v + 1) / 2 : v / 2
      while (c.i < g1) {
        const m = int(c), op = m & 7, count = m >> 3; if (op !== 7) { if (op === 1) n0 = T.p.length; for (let i = 0; i < count; i++) { x += zag(int(c)); y += zag(int(c)); T.p.push(x * z, y * z) } continue }
        const n1 = T.p.length; let s2 = 0, sx = 0, sy = 0; for (let i = n0, q = n1 - 2; i < n1; q = i, i += 2) { s2 += T.p[q] * T.p[i + 1] - T.p[i] * T.p[q + 1]; sx += T.p[i]; sy += T.p[i + 1] } const m2 = Math.abs(s2) / 2 * meter * meter, pts = (n1 - n0) / 2
        if (pts < 3 || !s2) { T.p.length = n0; continue }
        if (s2 > 0) { open = T.n++; T.first.push(T.ring.length - 1); T.h.push(Math.max(1, Math.round(h))); T.b.push(Math.round(low)); T.a.push(m2); T.x.push(sx / pts); T.y.push(sy / pts); T.r.push(low < 1 && h < 10.5 && m2 > 42 && m2 < 420 && pts <= 10 ? 1 : 0) } else { if (open < 0) { T.p.length = n0; continue } T.r[open] = 0; T.a[open] -= m2 }
        T.ring.push(T.p.length); n0 = n1
      }
    }
  })
  T.first.push(T.ring.length - 1); return { n: T.n, h: Uint16Array.from(T.h), b: Uint16Array.from(T.b), a: Float32Array.from(T.a), r: Uint8Array.from(T.r), x: Float32Array.from(T.x), y: Float32Array.from(T.y), ring: Int32Array.from(T.ring), first: Int32Array.from(T.first), p: Int16Array.from(T.p) }
}
const kept = new Map()   // the last few dozen tiles, already read
export function tile(x, y) {
  const k = `${x}/${y}`; let p = kept.get(k); if (p) { kept.delete(k); kept.set(k, p); return p }
  p = address().then(a => fetch(a.replace('{z}', 14).replace('{x}', x).replace('{y}', y))).then(async r => { if (r.status === 204 || r.status === 404) return read(new Uint8Array(0), 1); if (!r.ok) throw Error('no buildings'); const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / 16384))); return read(new Uint8Array(await r.arrayBuffer()), 40075016.7 * Math.cos(lat) / 16384 / EXT) })
  p.catch(() => kept.delete(k)); kept.set(k, p); if (kept.size > 90) kept.delete(kept.keys().next().value); return p
}

// ---- writing our own tile ----
// parts: [read tile, how far to shift it, size]. owner(mx, my) gives [precinct, block or -1], or nothing for land outside the state. cut(u): that precinct is split, so its buildings go by block
export function write(z, x, y, parts, owner, cut) {
  const out = new Out(), S = 2 ** z, body = { p: new Out(), b: new Out() }, vals = { p: new Map(), b: new Map() }
  for (const [T, dx, dy, k] of parts) for (let i = 0; i < T.n; i++) {
    const a = T.a[i], h = T.h[i]; if (k < 1 ? a < 150 && h < 12 : a < 11) continue   // from farther out only the bigger ones could be seen
    const o = owner((x + (T.x[i] + dx) * k / EXT) / S, (y + (T.y[i] + dy) * k / EXT) / S); if (!o) continue
    const to = o[1] >= 0 && cut(o[0]) ? 'b' : 'p', geo = new Out(64), f = new Out(96), X = q => Math.round((T.p[q] + dx) * k), Y = q => Math.round((T.p[q + 1] + dy) * k); let cx = 0, cy = 0
    for (let r = T.first[i]; r < T.first[i + 1]; r++) {
      const s = T.ring[r], line = new Out(48); let n = 0; geo.int(9); geo.int(zig(X(s) - cx)); geo.int(zig(Y(s) - cy)); cx = X(s); cy = Y(s)
      for (let q = s + 2; q < T.ring[r + 1]; q += 2) { const nx = X(q), ny = Y(q); if (nx === cx && ny === cy) continue; line.int(zig(nx - cx)); line.int(zig(ny - cy)); cx = nx; cy = ny; n++ }
      geo.int(n << 3 | 2); geo.add(line); geo.int(15)
    }
    f.int(8); f.int(to === 'b' ? o[1] : o[0]); f.part(2, tagged(vals[to], [h, T.b[i], Math.min(9999, Math.round(a)), k < 1 ? 0 : T.r[i], o[0], o[1] + 1])); f.int(24); f.int(3); f.part(4, geo); body[to].part(2, f)
  }
  for (const n of ['p', 'b']) layer(out, n, body[n], KEYS, vals[n]); return out
}
