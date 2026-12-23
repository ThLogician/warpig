// Geometry shared by the page and its map worker. A "topology" here is what pack.js opens: borders kept once, faces made of rings of borders.
export const GRID = 1e-5   // degrees in one step
export const endOf = (t, r) => r < 0 ? t.off[~r] : t.off[r + 1] - 1, startOf = (t, r) => r < 0 ? t.off[~r + 1] - 1 : t.off[r]

// Which face is under a point: look along a line to the right, and read off the near side of the first border it meets
export function locator(t) {
  const { off, x, y, right, left } = t, nA = right.length; let lo = Infinity, hi = -Infinity; for (let i = 0; i < y.length; i++) { if (y[i] < lo) lo = y[i]; if (y[i] > hi) hi = y[i] }
  const rows = Math.max(1, Math.min(4096, Math.ceil(Math.sqrt(x.length) * 1.5))), h = (hi - lo) / rows || 1, row = v => { const r = Math.floor((v - lo) / h); return r < 0 ? 0 : r >= rows ? rows - 1 : r }
  const count = new Int32Array(rows + 1)
  for (let a = 0; a < nA; a++) for (let i = off[a], e = off[a + 1] - 1; i < e; i++) { if (y[i] === y[i + 1]) continue; let p = row(y[i]), q = row(y[i + 1]); if (p > q) { const s = p; p = q; q = s } for (; p <= q; p++) count[p + 1]++ }
  for (let r = 0; r < rows; r++) count[r + 1] += count[r]; const seg = new Int32Array(count[rows]), own = new Int32Array(count[rows]), at = count.slice()
  for (let a = 0; a < nA; a++) for (let i = off[a], e = off[a + 1] - 1; i < e; i++) { if (y[i] === y[i + 1]) continue; let p = row(y[i]), q = row(y[i + 1]); if (p > q) { const s = p; p = q; q = s } for (; p <= q; p++) { seg[at[p]] = i; own[at[p]++] = a } }
  return (lng, lat) => {   // the face, or below zero for what lies beyond (-1 nothing, lower for a face in another file)
    const px = lng / GRID, py = lat / GRID; if (py < lo || py > hi) return -1; const r = row(py); let best = Infinity, face = -1
    for (let k = count[r]; k < count[r + 1]; k++) { const i = seg[k], y0 = y[i], y1 = y[i + 1]; if (y0 > py === y1 > py) continue; const X = x[i] + (py - y0) / (y1 - y0) * (x[i + 1] - x[i]); if (X >= px && X < best) { best = X; face = y1 > y0 ? left[own[k]] : right[own[k]] } }
    return face
  }
}
const ringArea = (t, r) => { let s = 0; for (let q = t.ring[r]; q < t.ring[r + 1]; q++) { const v = t.ref[q], d = v < 0 ? -1 : 1; for (let i = startOf(t, v), e = endOf(t, v); i !== e; i += d) s += t.x[i] * t.y[i + d] - t.x[i + d] * t.y[i] } return s / 2 }
const inRing = (t, r, px, py) => { let hit = false; for (let q = t.ring[r]; q < t.ring[r + 1]; q++) { const v = t.ref[q], d = v < 0 ? -1 : 1; for (let i = startOf(t, v), e = endOf(t, v); i !== e; i += d) { const ay = t.y[i], by = t.y[i + d]; if (ay > py !== by > py && px < (t.x[i + d] - t.x[i]) * (py - ay) / (by - ay) + t.x[i]) hit = !hit } } return hit }
// Each face's rings in drawing order: an outer edge, then the holes inside it. Outer edges run clockwise.
export function sorted(t) {
  if (t.order) return t; const n = t.ring.length - 1, order = t.order = new Int32Array(n), outer = t.outer = new Uint8Array(n)
  for (let f = 0; f < t.n; f++) {
    const a = t.face[f], b = t.face[f + 1]; if (b - a === 1) { order[a] = a; outer[a] = 1; continue }
    const out = [], holes = []; for (let r = a; r < b; r++) { const s = ringArea(t, r); s <= 0 ? out.push([r, -s, []]) : holes.push(r) } out.sort((p, q) => p[1] - q[1])
    for (const r of holes) { const i = startOf(t, t.ref[t.ring[r]]), d = t.ref[t.ring[r]] < 0 ? -1 : 1, px = (t.x[i] + t.x[i + d]) / 2, py = (t.y[i] + t.y[i + d]) / 2, o = out.length > 1 ? out.find(o => inRing(t, o[0], px, py)) ?? out.at(-1) : out[0]; o?.[2].push(r) }
    let k = a; for (const o of out.reverse()) { order[k] = o[0]; outer[k++] = 1; for (const r of o[2]) order[k++] = r }
  }
  return t
}
export const lineAt = (t, refs) => { const o = []; for (const v of refs) { const d = v < 0 ? -1 : 1, e = endOf(t, v); for (let i = startOf(t, v) + (o.length ? d : 0); ; i += d) { o.push([t.x[i] * GRID, t.y[i] * GRID]); if (i === e) break } } return o }
export function shapeOf(t, f) {   // one face as GeoJSON polygons
  sorted(t); const polys = []; for (let k = t.face[f]; k < t.face[f + 1]; k++) { const r = t.order[k], p = lineAt(t, t.ref.subarray(t.ring[r], t.ring[r + 1])); if (p.length < 4) continue; t.outer[k] || !polys.length ? polys.push([p]) : polys.at(-1).push(p) } return polys
}
export function boxOf(t, f, b = [Infinity, Infinity, -Infinity, -Infinity]) { for (let q = t.ring[t.face[f]]; q < t.ring[t.face[f + 1]]; q++) { const a = t.ref[q] < 0 ? ~t.ref[q] : t.ref[q]; for (let i = t.off[a]; i < t.off[a + 1]; i++) { const X = t.x[i] * GRID, Y = t.y[i] * GRID; if (X < b[0]) b[0] = X; if (Y < b[1]) b[1] = Y; if (X > b[2]) b[2] = X; if (Y > b[3]) b[3] = Y } } return b }

// Joins borders into bigger faces. of: which big face each small one belongs to. Borders inside one big face drop out.
export function trace(t, of, n, only) {
  const { off, x, y, right, left } = t, nA = right.length, side = v => v < 0 ? -1 : of(v), out = new Map(), key = i => (x[i] + 18000000) * 18000001 + y[i] + 9000000, live = new Uint8Array(nA), R = new Int32Array(nA), L = new Int32Array(nA)
  const list = only ?? Int32Array.from({ length: nA }, (_, i) => i); for (const a of list) { R[a] = side(right[a]); L[a] = left[a] < 0 ? -1 : of(left[a]); if (R[a] === L[a]) continue; live[a] = 1; for (const h of [a, ~a]) { const f = h < 0 ? L[a] : R[a]; if (f < 0) continue; const k = key(startOf(t, h)), l = out.get(k); l ? l.push(h) : out.set(k, [h]) } }
  const rings = Array.from({ length: n }, () => []), done = new Set()
  for (const a of list) if (live[a]) for (const h0 of [a, ~a]) {
    const f = h0 < 0 ? L[a] : R[a]; if (f < 0 || done.has(h0)) continue; const refs = [], s = key(startOf(t, h0)); let h = h0
    for (let guard = 0; guard < 1e6; guard++) {
      done.add(h); refs.push(h); const e = endOf(t, h), k = key(e); if (k === s) break; const d = h < 0 ? -1 : 1, ix = x[e] - x[e - d], iy = y[e] - y[e - d]; let best, turn = -9
      for (const g of out.get(k) ?? []) { if (done.has(g) || (g < 0 ? L[~g] : R[g]) !== f) continue; const b = startOf(t, g), gd = g < 0 ? -1 : 1, ox = x[b + gd] - x[b], oy = y[b + gd] - y[b], ang = Math.atan2(-(ix * oy - iy * ox), ix * ox + iy * oy); if (ang > turn) { turn = ang; best = g } }
      if (best === undefined) break; h = best
    }
    rings[f].push(refs)
  }
  const face = new Int32Array(n + 1), ring = [0], ref = []; for (let f = 0; f < n; f++) { face[f] = ring.length - 1; for (const r of rings[f]) { for (const v of r) ref.push(v); ring.push(ref.length) } } face[n] = ring.length - 1
  return { n, off, x, y, right: R, left: L, live, face, ring: Int32Array.from(ring), ref: Int32Array.from(ref) }
}
// Ties loose lines end to end wherever exactly two of them meet. Takes and gives lists of border numbers (~n runs backward).
export function chain(t, refs) {
  const ends = new Map(), key = i => (t.x[i] + 18000000) * 18000001 + t.y[i] + 9000000, add = (k, r) => { const l = ends.get(k); l ? l.push(r) : ends.set(k, [r]) }; for (const r of refs) { add(key(startOf(t, r)), r); add(key(endOf(t, r)), ~r) }
  const used = new Set(), out = [], grow = (l, r) => { for (;;) { used.add(r < 0 ? ~r : r); l.push(r); const at = ends.get(key(endOf(t, r))); if (at.length !== 2) return; const n = at[0] === ~r ? at[1] : at[0]; if (used.has(n < 0 ? ~n : n)) return; r = n } }
  for (const r of refs) { if (used.has(r < 0 ? ~r : r)) continue; const a = ends.get(key(startOf(t, r))).length !== 2, b = ends.get(key(endOf(t, r))).length !== 2; if (a || b) { const l = []; grow(l, a ? r : ~r); out.push(l) } }
  for (const r of refs) if (!used.has(r < 0 ? ~r : r)) { const l = []; grow(l, r); out.push(l) }
  return out
}
// The width of the smallest circle around a set of points, in degrees. xs, ys: grid steps; n: how many are filled
export function around(xs, ys, n) {
  if (!n) return 0; const E = new Int32Array(8), D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], V = new Float64Array(8).fill(-Infinity)
  for (let i = 0; i < n; i++) { const X = xs[i], Y = ys[i]; if (X > V[0]) { V[0] = X; E[0] = i } if (X + Y > V[1]) { V[1] = X + Y; E[1] = i } if (Y > V[2]) { V[2] = Y; E[2] = i } if (Y - X > V[3]) { V[3] = Y - X; E[3] = i } if (-X > V[4]) { V[4] = -X; E[4] = i } if (-X - Y > V[5]) { V[5] = -X - Y; E[5] = i } if (-Y > V[6]) { V[6] = -Y; E[6] = i } if (X - Y > V[7]) { V[7] = X - Y; E[7] = i } }
  void D; const oct = [...E].map(i => [xs[i], ys[i]]), pts = oct.slice()   // points inside the eight-sided shape of extremes can't matter
  for (let i = 0; i < n; i++) { const X = xs[i], Y = ys[i]; for (let j = 0; j < 8; j++) { const a = oct[j], b = oct[(j + 1) % 8]; if ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0]) < 0) { pts.push([X, Y]); break } } }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = l => { const h = []; for (const p of l) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
  const hull = [...half(pts), ...half(pts.slice().reverse())]; if (!hull.length) return 0
  const far = (c, p) => Math.hypot(p[0] - c[0], p[1] - c[1]) > c[2] * (1 + 1e-10), two = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2]
  const three = (a, b, c) => { const d = 2 * turn(a, b, c), q = p => (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2, X = (q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d, Y = (q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d; return [a[0] + X, a[1] + Y, Math.hypot(X, Y)] }
  let c = [...hull[0], 0]; for (let i = 0; i < hull.length; i++) if (far(c, hull[i])) { c = [...hull[i], 0]; for (let j = 0; j < i; j++) if (far(c, hull[j])) { c = two(hull[i], hull[j]); for (let k = 0; k < j; k++) if (far(c, hull[k])) c = three(hull[i], hull[j], hull[k]) } }
  return c[2] * 2 * GRID
}
