// Strikes the medals. Each coin is a little landscape of heights, worked out here and lit like metal, so nothing is downloaded and it's sharp at any size. Works in the page and in a worker.
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
// ---- the four shapes, in a circle of radius 1 ----
const ring = (n, f) => 'M' + Array.from({ length: n }, (_, i) => { const a = i / n * TAU - Math.PI / 2, r = f(a, i); return `${(r * Math.cos(a)).toFixed(4)} ${(r * Math.sin(a)).toFixed(4)}` }).join('L') + 'Z'
const eight = a => { const s = Math.PI / 4, m = ((a % s) + s) % s - s / 2, flat = Math.cos(s / 2) / Math.cos(m); return Math.min(flat, 1 - .045) * 1.03 }   // eight sides, corners a little rounded
const SHAPES = [ring(180, () => 1), ring(180, () => 1), ring(320, eight), ring(360, a => 1 - .062 * (1 - Math.pow(Math.abs(Math.cos((a + Math.PI / 2) * 6)), .8))), 'M-.5-.86H.5L1-.36 0 1.02-1-.36Z']
// ---- metal: how dark to how bright, from the deepest shadow to a glint ----
const RAMP = [
  [[10, 11, 13], [32, 35, 40], [58, 62, 70], [90, 95, 105], [132, 138, 149], [184, 190, 201]],
  [[24, 9, 4], [92, 44, 20], [164, 90, 46], [217, 142, 86], [255, 208, 160], [255, 244, 226]],
  [[17, 20, 27], [84, 92, 105], [156, 166, 178], [210, 218, 226], [242, 247, 251], [255, 255, 255]],
  [[48, 24, 2], [146, 88, 8], [222, 158, 26], [252, 205, 72], [255, 236, 146], [255, 253, 232]],
  [[14, 26, 48], [64, 98, 138], [132, 176, 212], [196, 226, 244], [236, 250, 255], [255, 255, 255]],
  [[3, 10, 30], [10, 34, 84], [24, 72, 146], [70, 134, 200], [178, 220, 246], [250, 254, 255]],   // sapphire, for the picture set in a diamond
].map(r => { const o = new Uint8ClampedArray(768), at = [0, .2, .45, .7, .88, 1]; for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < 4 && t > at[k + 1]) k++; const f = (t - at[k]) / (at[k + 1] - at[k]); for (let c = 0; c < 3; c++) o[i * 3 + c] = r[k][c] + (r[k + 1][c] - r[k][c]) * f } return o })
// What a tilted bit of metal reflects: a big soft light above and to the left, a strip on the right, a dark floor. One table for polish, one for frosted parts, made when the first coin needs them
let POLISH, FROST; const lights = () => {
  POLISH = new Float32Array(65536); FROST = new Float32Array(65536); const A = [-.55, -.75, .62], B = [.92, -.1, .34], C = [.3, .85, .4]
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const x = i / 127.5 - 1, y = j / 127.5 - 1, q = x * x + y * y, z = q < 1 ? Math.sqrt(1 - q) : 0, rx = 2 * z * x, ry = 2 * z * y, rz = 2 * z * z - 1, dot = ([a, b, c]) => (rx * a + ry * b + rz * c) / Math.hypot(a, b, c)
    const key = dot(A), strip = dot(B), fill = dot(C), sky = .5 - ry * .5, o = j * 256 + i
    FROST[o] = .2 + .34 * sky + .5 * clamp(key) ** 1.6 + .12 * clamp(strip) ** 3 + .06 * clamp(fill); POLISH[o] = .1 + .3 * sky + .72 * ease(.62, .97, key) + .34 * ease(.8, .97, strip) + .1 * ease(.7, 1, fill) - .1 * ease(.2, .9, -ry * -1 + .2)
  }
}
// ---- distances: how far each pixel is inside (+) or outside (-) a painted shape ----
const INF = 1e20; let F = new Float64Array(0), Z, V
function line(g, o, s, n) { V[0] = 0; Z[0] = -INF; Z[1] = INF; F[0] = g[o]; for (let q = 1, k = 0, t = 0; q < n; q++) { F[q] = g[o + q * s]; const qq = q * q; do { const r = V[k]; t = (F[q] - F[r] + qq - r * r) / (q - r) / 2 } while (t <= Z[k] && --k > -1); k++; V[k] = q; Z[k] = t; Z[k + 1] = INF } for (let q = 0, k = 0; q < n; q++) { while (Z[k + 1] < q) k++; const r = V[k], d = q - r; g[o + q * s] = F[r] + d * d } }
const far = (g, w, h) => { const n = Math.max(w, h); if (F.length < n + 1) { F = new Float64Array(n + 1); Z = new Float64Array(n + 2); V = new Uint16Array(n + 1) } for (let x = 0; x < w; x++) line(g, x, w, h); for (let y = 0; y < h; y++) line(g, y * w, 1, w) }
const canvas = n => typeof document === 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n })
let pad, px; const paint = (n, draw) => { if (!pad) { pad = canvas(n); px = pad.getContext('2d', { willReadFrequently: true }) } if (pad.width !== n) pad.width = pad.height = n; px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, n, n); px.fillStyle = px.strokeStyle = '#000'; draw(px); return px.getImageData(0, 0, n, n).data }
// Only the box around the shape is measured, and `room` pixels past it. Nothing looks further out than that
function inside(d, n, room) {
  let x0 = n, x1 = -1, y0 = n, y1 = -1; for (let y = 0, i = 3; y < n; y++) for (let x = 0; x < n; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y }
  const o = new Float32Array(n * n).fill(-1e6); if (x1 < 0) return { d: o, box: [0, 0, 0, 0] }; x0 = Math.max(0, x0 - room); y0 = Math.max(0, y0 - room); x1 = Math.min(n, x1 + room + 1); y1 = Math.min(n, y1 + room + 1)
  const w = x1 - x0, h = y1 - y0, p = new Float64Array(w * h), q = new Float64Array(w * h); for (let y = 0, i = 0; y < h; y++) for (let x = 0, j = ((y + y0) * n + x0) * 4 + 3; x < w; x++, i++, j += 4) { const v = Math.fround(d[j] / 255); p[i] = v >= 1 ? 0 : v <= 0 ? INF : Math.max(0, .5 - v) ** 2; q[i] = v >= 1 ? INF : v <= 0 ? 0 : Math.max(0, v - .5) ** 2 }
  far(p, w, h); far(q, w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0, j = (y + y0) * n + x0; x < w; x++, i++, j++) o[j] = Math.sqrt(q[i]) - Math.sqrt(p[i]); return { d: o, box: [x0, y0, x1, y1] }
}
function blur(a, n, r) {
  const o = new Float32Array(a), t = new Float32Array(a.length), w = 1 / (2 * r + 1), e = n - 1
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < n; y++) { let s = 0; const b = y * n; for (let x = -r; x <= r; x++) s += o[b + clamp(x, 0, e)]; for (let x = 0; x < n; x++) { t[b + x] = s * w; const u = x + r + 1, v = x - r; s += o[b + (u > e ? e : u)] - o[b + (v < 0 ? 0 : v)] } }
    for (let x = 0; x < n; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[clamp(y, 0, e) * n + x]; for (let y = 0; y < n; y++) { o[y * n + x] = s * w; const u = y + r + 1, v = y - r; s += t[(u > e ? e : u) * n + x] - t[(v < 0 ? 0 : v) * n + x] } }
  } return o
}
// ---- the ground behind the picture, cut very shallow ----
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b }
const cut = (v, w) => { const f = Math.abs(v - Math.round(v)); return -ease(w, 0, f) }
const GROUND = {
  plain: () => 0, topo: (x, y, w) => cut((noise(x * 1.7 + 9, y * 1.7 + 4) + .45 * noise(x * 3.6, y * 3.6 + 7)) * 7, w * 3.4), rays: (x, y) => .9 * (Math.abs((Math.atan2(y, x) / TAU * 32 + 32.25) % 1 - .5) * 2 - .5), lines: (x, y, w) => cut(y * 11, w * 6), waves: (x, y, w) => cut(y * 7 + .22 * Math.sin(x * 11), w * 4.5),
  grid: (x, y, w) => Math.min(cut(x * 5.2, w * 3), cut(y * 5.2, w * 3)), rings: (x, y, w) => cut(Math.hypot(x, y) * 9, w * 5), weave: (x, y, w) => Math.min(cut((x + y) * 5.5, w * 4), cut((x - y) * 5.5, w * 4)), globe: (x, y, w) => { const r = Math.hypot(x, y) / .8; if (r >= 1) return 0; const z = Math.sqrt(1 - r * r); return Math.min(cut(Math.asin(y / .8) * 3.2, w * 4), cut(Math.atan2(x / .8, z) * 3.2, w * 4)) }, dots: (x, y, w) => { const a = x * 8, b = y * 8, c = Math.hypot(a - Math.round(a), b - Math.round(b)); return ease(.24, .1, c) },
}
// A blank: the coin before its picture. Coins of one shape, size and ground all start from the same one
const blanks = new Map(); function blank(k, ground, legend, n) {
  const id = [k, ground, legend, n].join('|'); let B = blanks.get(id); if (B) return B
  const m = n / 2, U = m * .93, gem = k === 4, shape = new Path2D(SHAPES[k] || SHAPES[1]), d0 = paint(n, c => { c.translate(m, m * (gem ? .985 : 1)); c.scale(U, U); c.fill(shape) }), on = new Float32Array(n * n), D = inside(d0, n, n).d, H = new Float32Array(n * n), fr = new Float32Array(n * n), X = new Float32Array(n), W = 1 / U
  for (let i = 0; i < on.length; i++) on[i] = d0[i * 4 + 3] / 255; for (let i = 0; i < n; i++) X[i] = (i + .5 - m) / U
  const g = GROUND[ground] ?? GROUND.topo, beads = 60, fine = U > 34
  if (!gem) for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) {
    const d = D[i] * W; if (d < -.03) continue; const x = X[q], y = X[j]; let h
    h = .62 * ease(0, .035, d) - .4 * ease(.085, .125, d); if (k === 3) h += .05 * ease(.0, .05, d) * Math.cos(Math.atan2(y, x) * 72) * ease(.1, .06, d)
    const r = Math.hypot(x, y), t = Math.atan2(y, x), ringAt = d - .165; if (legend) { h += .13 * ease(.015, .005, Math.abs(r - .575)); if (r < .56) h += .03 * g(x, y, W) * ease(.56, .53, r) } else if (k !== 2) { const step = TAU / beads, a = ((t % step) + step) % step - step / 2, e = Math.hypot(ringAt, a * r) / .021; if (e < 1) { h += .2 * Math.sqrt(1 - e * e); fr[i] = .4 } } else h += .12 * ease(.012, .004, Math.abs(ringAt)) + .07 * ease(.01, .003, Math.abs(ringAt - .03))
    if (!legend && d > .2 && fine) h += .032 * g(x, y, W) * ease(.2, .24, d)
    H[i] = h
  }
  if (blanks.size > 40) blanks.delete(blanks.keys().next().value); blanks.set(id, B = { on, D, H, fr, X, U, gem }); return B
}
// ---- the picture: a list of raised shapes. [path on a 512 grid, size, x, y, turn, height] ----
// Works out everything about a coin that doesn't depend on where the light is
export function strike({ art = [], ground = 'topo', k = 3, text = '', foot = '' }, n) {
  const legend = !!((text || foot) && k !== 4), { on, D, H: H0, fr: f0, X, U, gem } = blank(k, ground, legend, n), m = n / 2, H = H0.slice(), fr = f0.slice(), W = 1 / U, dome = Math.max(1.2, .095 * U), gap = Math.max(1, .022 * U), room = Math.ceil(.05 * U) + 2
  const lay = art.map(([d, s = 1, x = 0, y = 0, turn = 0, up = 1, mode]) => { const a = paint(n, c => { c.translate(m, m); c.scale(U, U); if (gem) c.translate(0, -.1); const z = legend ? .74 : 1; c.translate(x * z, y * z); c.rotate(turn * TAU / 360); c.scale(s * z / 512, s * z / 512); c.translate(-256, -256); if (mode) { c.lineWidth = mode; c.lineJoin = c.lineCap = 'round'; c.stroke(new Path2D(d)) } else c.fill(new Path2D(d)) }); return { ...inside(a, n, room), up } })
  const letters = legend && inside(paint(n, c => { c.translate(m, m); c.scale(U, U); arc(c, text, .7, true); if (foot) arc(c, foot, .7, false) }), n, room).d
  if (letters) for (let i = 0; i < H.length; i++) { const e = letters[i]; if (e > 0 && D[i] * W >= -.03) { H[i] = .2 + .3 * Math.sqrt(1 - (1 - clamp(e / (dome * .3))) ** 2); fr[i] = .7 } }
  for (const l of lay) for (let y = l.box[1]; y < l.box[3]; y++) for (let x = l.box[0], i = y * n + x; x < l.box[2]; x++, i++) { const e = l.d[i]; if (e <= -gap || D[i] * W < -.03) continue; if (e > 0) { const c = clamp(e / dome); H[i] = (gem ? .1 : .2) + l.up * (.12 + .3 * Math.sqrt(1 - (1 - c) * (1 - c))); fr[i] = .8 } else if (!gem) H[i] = Math.min(H[i], .2) }
  const S = blur(H, n, Math.max(1, Math.round(U * .012))), low = blur(H, n, Math.max(2, Math.round(U * .07))), nx = new Float32Array(n * n), ny = new Float32Array(n * n), cav = new Float32Array(n * n), P = U * .62, mix = U > 70 ? .5 : .35
  for (let i = 0; i < H.length; i++) H[i] = H[i] * mix + S[i] * (1 - mix)
  for (let j = 1; j < n - 1; j++) for (let q = 1; q < n - 1; q++) { const i = j * n + q; if (D[i] < -1.5) continue; const a = (H[i - 1] - H[i + 1]) * P * .5, b = (H[i - n] - H[i + n]) * P * .5, l = 1 / Math.sqrt(1 + a * a + b * b); nx[i] = a * l; ny[i] = b * l; cav[i] = clamp(1 + (H[i] - low[i]) * 1.5, .5, 1.16); if (legend && !(letters[i] > 0) && D[i] * W > .125) { const r = Math.hypot(X[q], X[j]); if (r > .585) cav[i] *= .66 } }
  return { n, k, on, D, nx, ny, cav, fr, X, U, gem, lay }
}
function arc(c, s, r, top) { c.save(); c.font = '18px Head'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const Q = .0092, up = c.measureText('H').actualBoundingBoxAscent / 2, w = [...s].map(ch => (c.measureText(ch).width + 1.9) * Q), all = w.reduce((a, b) => a + b, 0), f = Math.min(1, (top ? 3.5 : 2) * r / all / 1); let a = -all * f / r / 2; [...s].forEach((ch, i) => { const t = a + w[i] * f / r / 2; c.save(); c.rotate(top ? t : -t); c.translate(0, top ? -r : r); c.scale(f * Q, Math.min(1, f * 1.15) * Q); c.fillText(ch, 0, up); c.restore(); a += w[i] * f / r }); c.restore() }
// The cut stone of a diamond medal: flat faces around a table, each throwing back its own light
const FACES = (() => { const T = [[-.42, -.56], [.42, -.56], [.6, -.3], [0, .62], [-.6, -.3]], O = [[-.5, -.86], [.5, -.86], [1, -.36], [0, 1.02], [-1, -.36]], f = [], mid = (a, b, t = .5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, m = mid(O[i], O[j]); f.push([O[i], m, T[i]], [m, T[j], T[i]], [m, O[j], T[j]]) } return f })()
const inTri = (p, a, b, c) => { const s = (u, v) => (p[0] - v[0]) * (u[1] - v[1]) - (u[0] - v[0]) * (p[1] - v[1]), d = s(a, b), e = s(b, c), f = s(c, a); return !((d < 0 || e < 0 || f < 0) && (d > 0 || e > 0 || f > 0)) }
const cuts1 = new Map(); function faces({ n, X, D }) { let o = cuts1.get(n); if (o) return o; o = new Int8Array(n * n).fill(-1); for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) { if (D[i] < -1.5) continue; const p = [X[q], X[j] + .015]; let k = -1; for (let t = 0; t < FACES.length; t++) if (inTri(p, ...FACES[t])) { k = t; break } o[i] = k } cuts1.set(n, o); return o }
// The brushed grain of the flat parts, which turns with the light. Kept for each size: every pixel's angle, its own speck, and the grain with the light at rest
const REST = -2.2, grains = new Map(); function grain({ n, X }) {
  let g = grains.get(n); if (g) return g; g = { angle: new Float64Array(n * n), speck: new Float64Array(n * n), still: new Float64Array(n * n) }
  for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) { const t = g.angle[i] = Math.atan2(X[j], X[q]); g.speck[i] = .05 * (hash(Math.round(t * 90), 1) - .5); g.still[i] = .1 * Math.cos(2 * (t - REST)) + g.speck[i] } if (grains.size > 20) grains.delete(grains.keys().next().value); grains.set(n, g); return g
}
// Light falls on it. lx, ly: how far the light, or the hand holding the coin, has moved
export function shine(C, out, lx = 0, ly = 0) {
  if (!POLISH) lights(); const { n, k, on, D, nx, ny, cav, fr, X, U } = C, ramp = RAMP[k], face = C.gem ? C.face ?? faces(C) : null, W = 1 / U, { angle, speck, still } = C.grain ?? grain(C), turn = REST + lx * 1.6
  for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) {
    const a = on[i], o = i * 4; if (!a) { out[o + 3] = 0; continue } const x = X[q], y = X[j]; let u = nx[i] + lx * .35, v = ny[i] + ly * .35, lum, R, G, B; const f = fr[i], blue = C.gem && f, flat = 1 - Math.min(1, (Math.abs(nx[i]) + Math.abs(ny[i])) * 3)
    if (C.gem && !f) {
      const t = face[i], N = t < 0 ? null : FACES[t]; let p, s; if (N) { const cx = (N[0][0] + N[1][0] + N[2][0]) / 3, cy = (N[0][1] + N[1][1] + N[2][1]) / 3, h = hash(t * 3.1, 7); p = cx * .62 + (x - cx) * .5 + (h - .5) * .3 + lx * .5; s = cy * .62 + (y - cy) * .5 + (hash(t, 2) - .5) * .3 + ly * .5 } else { const w = Math.atan2(y - .02, x), z = Math.floor(w / TAU * 10 + 20), h = hash(z, 3); p = Math.cos((z + .5) / 10 * TAU) * .3 + x * .28 + (h - .5) * .24 + lx * .5; s = Math.sin((z + .5) / 10 * TAU) * .3 + y * .28 + (hash(z, 8) - .5) * .24 + ly * .5 }
      const at = (e, g) => POLISH[(clamp(g * 127.5 + 127.5, 0, 255) | 0) * 256 + (clamp(e * 127.5 + 127.5, 0, 255) | 0)], base = N ? .06 : .2; R = at(p - .035, s) * 1.02 + base; G = at(p, s) + base + .02; B = at(p + .035, s) * 1.02 + base + .08; let c = (N ? 1 : .84) * (D[i] * W < .022 ? 1.3 : 1); if (t !== face[i + 1] || t !== face[i + n]) c *= 1.28; for (const l of C.lay) { const e = l.d[i] * W; if (e > -.05) c *= .45 + .55 * ease(-.008, -.05, e) } const put = (l, z) => { const e = clamp(l * c) * 255 | 0; return ramp[e * 3 + z] }; out[o] = put(R, 0); out[o + 1] = put(G, 1); out[o + 2] = put(B, 2); out[o + 3] = a * 255; continue
    }
    const r2 = x * x + y * y; if (!f) { u += x * .2 * flat; v += y * .2 * flat } const e = (clamp(v * 127.5 + 127.5, 0, 255) | 0) * 256 + (clamp(u * 127.5 + 127.5, 0, 255) | 0); lum = POLISH[e] * (1 - f) + FROST[e] * f
    if (!f && flat > 0) lum += flat * (lx ? .1 * Math.cos(2 * (angle[i] - turn)) + speck[i] : still[i]) * Math.min(1, r2 * 3); lum *= cav[i]; const z = (clamp(blue ? lum * .86 : lum) * 255 | 0) * 3, m = blue ? RAMP[5] : ramp; out[o] = m[z]; out[o + 1] = m[z + 1]; out[o + 2] = m[z + 2]; out[o + 3] = a * 255
  } return out
}
// Everything it takes to turn a coin in the light, worked out ahead, so that the page only has to do the shining
export const ready = (spec, n) => { if (!POLISH) lights(); const C = strike(spec, n); return { ...C, lay: C.lay.map(l => ({ d: l.d })), grain: grain(C), ...(C.gem ? { face: faces(C) } : {}), lamp: [POLISH, FROST] } }
export const lamp = l => { [POLISH, FROST] = l }
// A coin on a canvas of its own. n: its size in screen pixels
export function coin(spec, n) {
  const over = n < 110 ? 2 : 1, c = canvas(n), x = c.getContext('2d'), C = strike(spec, n * over), im = new ImageData(C.n, C.n); shine(C, im.data)
  if (over === 1) x.putImageData(im, 0, 0); else { const t = canvas(C.n); t.getContext('2d').putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, n, n) } c.struck = C; return c
}
export const specOf = (o, A) => ({ k: +o.k || 0, ground: o.g ?? 'plain', text: o.top ?? '', foot: o.foot ?? '', art: A[o.a] ? [[A[o.a], (+o.z || 1.12) * (+o.k === 4 ? .86 : 1), 0, +o.k === 4 ? -.02 : 0, +o.t || 0]] : [] })
