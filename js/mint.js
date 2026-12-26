// Strikes the medals. Each coin is a little landscape of heights, worked out here and lit like metal, so nothing is downloaded and it's sharp at any size.
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
// ---- the four shapes, in a circle of radius 1 ----
const ring = (n, f) => 'M' + Array.from({ length: n }, (_, i) => { const a = i / n * TAU - Math.PI / 2, r = f(a, i); return `${(r * Math.cos(a)).toFixed(4)} ${(r * Math.sin(a)).toFixed(4)}` }).join('L') + 'Z'
const eight = a => { const s = Math.PI / 4, m = ((a % s) + s) % s - s / 2, flat = Math.cos(s / 2) / Math.cos(m); return Math.min(flat, 1 - .045) * 1.03 }   // eight sides, corners a little rounded
export const SHAPES = [ring(180, () => 1), ring(180, () => 1), ring(320, eight), ring(360, a => 1 - .062 * (1 - Math.pow(Math.abs(Math.cos((a + Math.PI / 2) * 6)), .8))), 'M-.5-.86H.5L1-.36 0 1.02-1-.36Z']
// ---- metal: how dark to how bright, from the deepest shadow to a glint ----
export const RAMP = [
  [[10, 11, 13], [32, 35, 40], [58, 62, 70], [90, 95, 105], [132, 138, 149], [184, 190, 201]],
  [[24, 9, 4], [92, 44, 20], [164, 90, 46], [217, 142, 86], [255, 208, 160], [255, 244, 226]],
  [[17, 20, 27], [84, 92, 105], [156, 166, 178], [210, 218, 226], [242, 247, 251], [255, 255, 255]],
  [[48, 24, 2], [146, 88, 8], [222, 158, 26], [252, 205, 72], [255, 236, 146], [255, 253, 232]],
  [[14, 26, 48], [64, 98, 138], [132, 176, 212], [196, 226, 244], [236, 250, 255], [255, 255, 255]],
  [[3, 10, 30], [10, 34, 84], [24, 72, 146], [70, 134, 200], [178, 220, 246], [250, 254, 255]],   // sapphire, for the picture set in a diamond
].map(r => { const o = new Uint8ClampedArray(768), at = [0, .2, .45, .7, .88, 1]; for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < 4 && t > at[k + 1]) k++; const f = (t - at[k]) / (at[k + 1] - at[k]); for (let c = 0; c < 3; c++) o[i * 3 + c] = r[k][c] + (r[k + 1][c] - r[k][c]) * f } return o })
// What a tilted bit of metal reflects: a big soft light above and to the left, a strip on the right, a dark floor. One table for polish, one for frosted parts
const light = soft => { const o = new Float32Array(65536); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
  let x = i / 127.5 - 1, y = j / 127.5 - 1; const q = x * x + y * y, z = q < 1 ? Math.sqrt(1 - q) : 0; const rx = 2 * z * x, ry = 2 * z * y, rz = 2 * z * z - 1, dot = (a, b, c) => (rx * a + ry * b + rz * c) / Math.hypot(a, b, c)
  const key = dot(-.55, -.75, .62), strip = dot(.92, -.1, .34), fill = dot(.3, .85, .4), sky = .5 - ry * .5
  o[j * 256 + i] = soft ? .2 + .34 * sky + .5 * clamp(key) ** 1.6 + .12 * clamp(strip) ** 3 + .06 * clamp(fill) : .1 + .3 * sky + .72 * ease(.62, .97, key) + .34 * ease(.8, .97, strip) + .1 * ease(.7, 1, fill) - .1 * ease(.2, .9, -ry * -1 + .2)
} return o }
export const POLISH = light(false), FROST = light(true)
// ---- distances: how far each pixel is inside (+) or outside (-) a painted shape ----
let F = new Float64Array(0), Z, V; const INF = 1e20
function line(g, o, s, n) { V[0] = 0; Z[0] = -INF; Z[1] = INF; F[0] = g[o]; for (let q = 1, k = 0, t = 0; q < n; q++) { F[q] = g[o + q * s]; const qq = q * q; do { const r = V[k]; t = (F[q] - F[r] + qq - r * r) / (q - r) / 2 } while (t <= Z[k] && --k > -1); k++; V[k] = q; Z[k] = t; Z[k + 1] = INF } for (let q = 0, k = 0; q < n; q++) { while (Z[k + 1] < q) k++; const r = V[k], d = q - r; g[o + q * s] = F[r] + d * d } }
const far = (g, n) => { if (F.length < n + 1) { F = new Float64Array(n + 1); Z = new Float64Array(n + 2); V = new Uint16Array(n + 1) } for (let x = 0; x < n; x++) line(g, x, n, n); for (let y = 0; y < n; y++) line(g, y * n, 1, n); return g }
let pad, px; function paint(n, draw) { if (!pad) { pad = document.createElement('canvas'); px = pad.getContext('2d', { willReadFrequently: true }) } if (pad.width !== n) { pad.width = pad.height = n } px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, n, n); px.fillStyle = px.strokeStyle = '#000'; draw(px, n); const d = px.getImageData(0, 0, n, n).data, a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; return a }
function inside(a, n) { const p = new Float64Array(n * n), q = new Float64Array(n * n); for (let i = 0; i < a.length; i++) { const v = a[i]; p[i] = v >= 1 ? 0 : v <= 0 ? INF : Math.max(0, .5 - v) ** 2; q[i] = v >= 1 ? INF : v <= 0 ? 0 : Math.max(0, v - .5) ** 2 } far(p, n); far(q, n); const o = new Float32Array(n * n); for (let i = 0; i < o.length; i++) o[i] = Math.sqrt(q[i]) - Math.sqrt(p[i]); return o }
function blur(a, n, r) { const o = new Float32Array(a), t = new Float32Array(a.length), w = 1 / (2 * r + 1); for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < n; y++) { let s = 0; const b = y * n; for (let x = -r; x <= r; x++) s += o[b + clamp(x, 0, n - 1)]; for (let x = 0; x < n; x++) { t[b + x] = s * w; s += o[b + Math.min(n - 1, x + r + 1)] - o[b + Math.max(0, x - r)] } } for (let x = 0; x < n; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[clamp(y, 0, n - 1) * n + x]; for (let y = 0; y < n; y++) { o[y * n + x] = s * w; s += t[Math.min(n - 1, y + r + 1) * n + x] - t[Math.max(0, y - r) * n + x] } } } return o }
// ---- the ground behind the picture, cut very shallow ----
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b }
const cut = (v, w) => { const f = Math.abs(v - Math.round(v)); return -ease(w, 0, f) }
const GROUND = {
  plain: () => 0, topo: (x, y, w) => cut((noise(x * 1.7 + 9, y * 1.7 + 4) + .45 * noise(x * 3.6, y * 3.6 + 7)) * 7, w * 3.4), rays: (x, y) => .9 * (Math.abs((Math.atan2(y, x) / TAU * 32 + 32.25) % 1 - .5) * 2 - .5), lines: (x, y, w) => cut(y * 11, w * 6), waves: (x, y, w) => cut(y * 7 + .22 * Math.sin(x * 11), w * 4.5),
  grid: (x, y, w) => Math.min(cut(x * 5.2, w * 3), cut(y * 5.2, w * 3)), rings: (x, y, w) => cut(Math.hypot(x, y) * 9, w * 5), weave: (x, y, w) => Math.min(cut((x + y) * 5.5, w * 4), cut((x - y) * 5.5, w * 4)), globe: (x, y, w) => { const r = Math.hypot(x, y) / .8; if (r >= 1) return 0; const z = Math.sqrt(1 - r * r); return Math.min(cut(Math.asin(y / .8) * 3.2, w * 4), cut(Math.atan2(x / .8, z) * 3.2, w * 4)) }, dots: (x, y, w) => { const a = x * 8, b = y * 8, c = Math.hypot(a - Math.round(a), b - Math.round(b)); return ease(.24, .1, c) },
}
// ---- the picture: a list of raised shapes. [path on a 512 grid, size, x, y, turn, height] ----
// Works out everything about a coin that doesn't depend on where the light is
export function strike({ art = [], ground = 'topo', k = 3, text = '', foot = '' }, n) {
  const m = n / 2, R = m * .93, shape = new Path2D(SHAPES[k] || SHAPES[1]), gem = k === 4, on = paint(n, c => { c.translate(m, m * (gem ? .985 : 1)); c.scale(R, R); c.fill(shape) }), D = inside(on, n), H = new Float32Array(n * n), fr = new Float32Array(n * n), U = R, wpx = 1 / U
  const rim = gem ? .3 : .13, X = new Float32Array(n), W = 1 / U; for (let i = 0; i < n; i++) X[i] = (i + .5 - m) / U
  const legend = (text || foot) && !gem, lay = art.map(([d, s = 1, x = 0, y = 0, turn = 0, up = 1, mode]) => { const a = paint(n, c => { c.translate(m, m); c.scale(U, U); if (gem) c.translate(0, -.1); const z = legend ? .74 : 1; c.translate(x * z, y * z); c.rotate(turn * TAU / 360); c.scale(s * z / 512, s * z / 512); c.translate(-256, -256); if (mode) { c.lineWidth = mode; c.lineJoin = c.lineCap = 'round'; c.stroke(new Path2D(d)) } else c.fill(new Path2D(d)) }); return { d: inside(a, n), up } })
  const letters = legend && inside(paint(n, c => { c.translate(m, m); c.scale(U, U); arc(c, text, .7, true); if (foot) arc(c, foot, .7, false) }), n)
  const g = GROUND[ground] ?? GROUND.topo, dome = Math.max(1.2, .095 * U), gap = Math.max(1, .022 * U), beads = 60, fine = U > 34
  for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) {
    const d = D[i] * W; if (d < -.03) continue; const x = X[q], y = X[j]; let h
    if (gem) h = 0; else {
      h = .62 * ease(0, .035, d) - .4 * ease(.085, .125, d); if (k === 3) h += .05 * ease(.0, .05, d) * Math.cos(Math.atan2(y, x) * 72) * ease(.1, .06, d)
      const r = Math.hypot(x, y), t = Math.atan2(y, x), ringAt = d - .165; if (legend) { h += .13 * ease(.015, .005, Math.abs(r - .575)); if (r < .56) h += .03 * g(x, y, W) * ease(.56, .53, r) } else if (k !== 2) { const step = TAU / beads, a = ((t % step) + step) % step - step / 2, e = Math.hypot(ringAt, a * r) / .021; if (e < 1) { h += .2 * Math.sqrt(1 - e * e); fr[i] = .4 } } else h += .12 * ease(.012, .004, Math.abs(ringAt)) + .07 * ease(.01, .003, Math.abs(ringAt - .03))
      if (!legend && d > .2 && fine) h += .032 * g(x, y, W) * ease(.2, .24, d)
    }
    if (letters && letters[i] > -gap) { const e = letters[i]; if (e > 0) { h = .2 + .3 * Math.sqrt(1 - (1 - clamp(e / (dome * .3))) ** 2); fr[i] = .7 } }
    for (const l of lay) { const e = l.d[i]; if (e > 0) { const c = clamp(e / dome); h = (gem ? .1 : .2) + l.up * (.12 + .3 * Math.sqrt(1 - (1 - c) * (1 - c))); fr[i] = .8 } else if (e > -gap && !gem) h = Math.min(h, .2) }
    H[i] = h
  }
  const S = blur(H, n, Math.max(1, Math.round(U * .012))), low = blur(H, n, Math.max(2, Math.round(U * .07))), nx = new Float32Array(n * n), ny = new Float32Array(n * n), cav = new Float32Array(n * n), P = U * .62, mix = U > 70 ? .5 : .35
  for (let i = 0; i < H.length; i++) H[i] = H[i] * mix + S[i] * (1 - mix)
  for (let j = 1; j < n - 1; j++) for (let q = 1; q < n - 1; q++) { const i = j * n + q; if (D[i] < -1.5) continue; const a = (H[i - 1] - H[i + 1]) * P * .5, b = (H[i - n] - H[i + n]) * P * .5, l = 1 / Math.sqrt(1 + a * a + b * b); nx[i] = a * l; ny[i] = b * l; cav[i] = clamp(1 + (H[i] - low[i]) * 1.5, .5, 1.16); if (legend && !(letters[i] > 0) && D[i] * W > .125) { const r = Math.hypot(X[q], X[j]); if (r > .585) cav[i] *= .66 } }
  return { n, k, on, D, H, nx, ny, cav, fr, X, U, gem, lay }
}
function arc(c, s, r, top) { c.save(); c.font = '18px Head'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const Q = .0092, up = c.measureText('H').actualBoundingBoxAscent / 2, w = [...s].map(ch => (c.measureText(ch).width + 1.9) * Q), all = w.reduce((a, b) => a + b, 0), f = Math.min(1, (top ? 3.5 : 2) * r / all / 1); let a = -all * f / r / 2; [...s].forEach((ch, i) => { const t = a + w[i] * f / r / 2; c.save(); c.rotate(top ? t : -t); c.translate(0, top ? -r : r); c.scale(f * Q, Math.min(1, f * 1.15) * Q); c.fillText(ch, 0, up); c.restore(); a += w[i] * f / r }); c.restore() }
// The cut stone of a diamond medal: flat faces around a table, each throwing back its own light
const FACES = (() => { const T = [[-.42, -.56], [.42, -.56], [.6, -.3], [0, .62], [-.6, -.3]], O = [[-.5, -.86], [.5, -.86], [1, -.36], [0, 1.02], [-1, -.36]], f = [], mid = (a, b, t = .5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, m = mid(O[i], O[j]), q = mid(T[i], T[j]); f.push([O[i], m, T[i]], [m, T[j], T[i]], [m, O[j], T[j]]); void q } return { T, f } })()
const inTri = (p, a, b, c) => { const s = (u, v) => (p[0] - v[0]) * (u[1] - v[1]) - (u[0] - v[0]) * (p[1] - v[1]), d = s(a, b), e = s(b, c), f = s(c, a); return !((d < 0 || e < 0 || f < 0) && (d > 0 || e > 0 || f > 0)) }
function faces(C) { if (C.face) return C.face; const { n, X } = C, o = new Int8Array(n * n).fill(-1), { T, f } = FACES; for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) { if (C.D[i] < -1.5) continue; const p = [X[q], X[j] + .015]; let k = -1; for (let t = 0; t < f.length; t++) if (inTri(p, ...f[t])) { k = t; break } o[i] = k } void T; return C.face = o }
// Light falls on it. lx, ly: how far the light, or the hand holding the coin, has moved
export function shine(C, out, lx = 0, ly = 0) {
  const { n, k, on, D, nx, ny, cav, fr, X, U } = C, ramp = RAMP[k], face = C.gem ? faces(C) : null, W = 1 / U, turn = -2.2 + lx * 1.6
  for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) {
    const a = on[i], o = i * 4; if (!a) { out[o + 3] = 0; continue } const x = X[q], y = X[j]; let u = nx[i] + lx * .35, v = ny[i] + ly * .35, lum, R, G, B; const f = fr[i], blue = C.gem && f, flat = 1 - Math.min(1, (Math.abs(nx[i]) + Math.abs(ny[i])) * 3)
    if (C.gem && !f) {
      const t = face[i], N = t < 0 ? null : FACES.f[t]; let p, s; if (N) { const cx = (N[0][0] + N[1][0] + N[2][0]) / 3, cy = (N[0][1] + N[1][1] + N[2][1]) / 3, h = hash(t * 3.1, 7); p = cx * .62 + (x - cx) * .5 + (h - .5) * .3 + lx * .5; s = cy * .62 + (y - cy) * .5 + (hash(t, 2) - .5) * .3 + ly * .5 } else { const w = Math.atan2(y - .02, x), z = Math.floor(w / TAU * 10 + 20), h = hash(z, 3); p = Math.cos((z + .5) / 10 * TAU) * .3 + x * .28 + (h - .5) * .24 + lx * .5; s = Math.sin((z + .5) / 10 * TAU) * .3 + y * .28 + (hash(z, 8) - .5) * .24 + ly * .5 }
      const at = (e, g) => POLISH[(clamp(g * 127.5 + 127.5, 0, 255) | 0) * 256 + (clamp(e * 127.5 + 127.5, 0, 255) | 0)], base = N ? .06 : .2; R = at(p - .035, s) * 1.02 + base; G = at(p, s) + base + .02; B = at(p + .035, s) * 1.02 + base + .08; let c = (N ? 1 : .84) * (D[i] * W < .022 ? 1.3 : 1); if (t !== face[i + 1] || t !== face[i + n]) c *= 1.28; for (const l of C.lay) { const e = l.d[i] * W; if (e > -.05) c *= .45 + .55 * ease(-.008, -.05, e) } const put = (l, z) => { const e = clamp(l * c) * 255 | 0; return ramp[e * 3 + z] }; out[o] = put(R, 0); out[o + 1] = put(G, 1); out[o + 2] = put(B, 2); out[o + 3] = a * 255; continue
    }
    const r2 = x * x + y * y; if (!f) { u += x * .2 * flat; v += y * .2 * flat } const e = (clamp(v * 127.5 + 127.5, 0, 255) | 0) * 256 + (clamp(u * 127.5 + 127.5, 0, 255) | 0); lum = POLISH[e] * (1 - f) + FROST[e] * f
    if (!f && flat > 0) { const t = Math.atan2(y, x); lum += flat * (.1 * Math.cos(2 * (t - turn)) + .05 * (hash(Math.round(t * 90), 1) - .5)) * Math.min(1, r2 * 3) } lum *= cav[i]; const z = (clamp(blue ? lum * .86 : lum) * 255 | 0) * 3, m = blue ? RAMP[5] : ramp; out[o] = m[z]; out[o + 1] = m[z + 1]; out[o + 2] = m[z + 2]; out[o + 3] = a * 255
  } return out
}
// A coin on a canvas, ready to show. size in screen pixels
export function coin(spec, size, ratio = Math.min(3, devicePixelRatio || 1)) {
  const n = Math.round(size * ratio), over = n < 110 ? 2 : 1, c = document.createElement('canvas'), x = c.getContext('2d'), C = strike(spec, n * over), im = new ImageData(C.n, C.n); shine(C, im.data); c.width = c.height = n
  if (over === 1) x.putImageData(im, 0, 0); else { const t = document.createElement('canvas'); t.width = t.height = C.n; t.getContext('2d').putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, n, n) } c.struck = C; return c
}
// ---- <w-coin k a g s z t top foot live>: a coin anywhere in the page. k: the metal, a: its picture, g: the ground, s: the size ----
import { load } from './model.js'
let ART = null, KEPT = null; const pictures = () => ART ??= load('js/art.json').then(a => KEPT = a).catch(() => { ART = null; return {} }), made = new Map(), line1 = []; let busy = 0
const seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); line1.push(e.target); if (!busy) busy = requestAnimationFrame(work) } }, { rootMargin: '240px' })
async function work() { const A = await pictures(), t = performance.now(); while (line1.length && performance.now() - t < 11) { const e = line1.shift(); if (e.isConnected) e.show(A) } busy = line1.length ? requestAnimationFrame(work) : 0 }
export const specOf = (o, A) => ({ k: +o.k || 0, ground: o.g ?? 'plain', text: o.top ?? '', foot: o.foot ?? '', art: A[o.a] ? [[A[o.a], (+o.z || 1.12) * (+o.k === 4 ? .86 : 1), 0, +o.k === 4 ? -.02 : 0, +o.t || 0]] : [] })
customElements.define('w-coin', class extends HTMLElement {
  connectedCallback() { if (this.firstChild) return; const s = +this.getAttribute('s') || 40; this.style.width = this.style.height = `${s}px`; this.setAttribute('aria-hidden', 'true'); this.put(document.createElement('canvas')); if (KEPT && made.has(this.id1())) this.show(KEPT); else seen.observe(this) }   // one that's been struck before appears at once
  disconnectedCallback() { seen.unobserve(this); this.stop?.() }
  put(c) { this.append(c); this.pic = c }
  id1() { const g = n => this.getAttribute(n), s = +g('s') || 40; return this.hasAttribute('live') ? '' : [g('k'), g('a'), g('g'), g('z'), g('t'), g('top'), g('foot'), Math.round(s * Math.min(2, devicePixelRatio || 1))].map(v => v ?? '').join('|') }
  async show(A) {
    const o = Object.fromEntries([...this.attributes].map(a => [a.name, a.value])), s = +o.s || 40, live = 'live' in o, r = Math.min(live ? 1.6 : 2, devicePixelRatio || 1), n = Math.round(s * r), id = this.id1(); if (o.top || o.foot) await document.fonts.load('18px Head').catch(() => 0)
    let c = made.get(id); if (!c || live) { c = coin(specOf(o, A), s, r); if (!live) { made.set(id, c); if (made.size > 500) made.delete(made.keys().next().value) } }
    this.pic.width = n; this.pic.height = n; const x = this.pic.getContext('2d'); x.drawImage(c, 0, 0); this.classList.add('up'); if (live) this.catch(c.struck, x, n)
  }
  // The big ones turn a little toward the pointer, and the light moves across them
  catch(C, x, n) {
    if (C.n !== n) return; const im = new ImageData(n, n), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, host = this.closest('dialog,.win,section') ?? this; let want = [0, 0], at = [0, 0], id = 0
    const step = () => { at = at.map((v, i) => v + (want[i] - v) * .16); shine(C, im.data, ...at); x.putImageData(im, 0, 0); this.pic.style.transform = `perspective(700px) rotateX(${(at[1] * -9).toFixed(2)}deg) rotateY(${(at[0] * 11).toFixed(2)}deg)`; id = Math.abs(want[0] - at[0]) + Math.abs(want[1] - at[1]) > .01 ? requestAnimationFrame(step) : 0 }, go = (a, b) => { want = [a, b]; if (!id) id = requestAnimationFrame(step) }
    const move = e => { const r = this.getBoundingClientRect(); go(clamp((e.clientX - r.x - r.width / 2) / 260, -1, 1), clamp((e.clientY - r.y - r.height / 2) / 260, -1, 1)) }; if (calm) return
    host.addEventListener('pointermove', move, { passive: true }); this.stop = () => { cancelAnimationFrame(id); host.removeEventListener('pointermove', move) }; at = [-1.1, -.5]; go(0, 0)
  }
})
const q = v => String(v).replace(/[&"<>]/g, c => `&#${c.charCodeAt(0)};`)
export const coinHTML = (k, s, a, o = {}) => `<w-coin k="${k}" s="${s}"${a ? ` a="${a}"` : ''}${Object.entries(o).map(([n, v]) => v === true ? ` ${n}` : v || v === 0 ? ` ${n}="${q(v)}"` : '').join('')}></w-coin>`
