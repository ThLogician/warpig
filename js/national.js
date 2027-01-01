// The flat national map: states or districts over shaded relief, with small-state buttons. Also the lines every state view is drawn from: districts since 1789, and counties as they were.
import { S, STATES, load, congress } from './model.js'
import { now, races, main, stateFill, fill, REDREW, within, mapOf, byDistrict, held, together } from './results.js'
import { LEG, shape, loadLines, flatLines, from } from './legs.js'
import { $, say } from './ui.js'
import { LOOK, hair, lettering } from './looks.js'
const svg = $('us'), SMALL = ['NH', 'VT', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD'], ASPECT = 975 / 610
const NUDGE = { LA: [-10, 0], FL: [14, 4], MI: [12, 24], ID: [0, 16], KY: [8, 2], CA: [-8, 0], WV: [-4, 5], HI: [-14, -12], AK: [0, -4], MN: [-4, 0], VA: [8, 3], NY: [4, 0], TN: [0, 1], OK: [8, 0] }
let shapes, hooks, boxed = ''
export async function setup(h) {
  hooks = h; const { s: all, m: borders } = await load('data/us.json'); shapes = {}; for (const s in all) shapes[s] = { d: all[s][0], c: all[s].slice(1) }   // written by build/us.mjs
  svg.innerHTML = `<defs><pattern id="flip" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.5" height="7" fill="#000" opacity=".28"/></pattern></defs><g id="gS">${Object.entries(shapes).map(([s, x]) => `<path class="st" data-s="${s}" d="${x.d}" style="fill:${stateFill(s)}"/>`).join('')}</g><g id="gD" hidden></g><g id="gF" fill="url(#flip)" style="pointer-events:none"></g><image width="975" height="610" style="pointer-events:none" id="gR"/><path class="ln" d="${borders}"/><path class="on" id="gH"/><g id="gT">${Object.entries(shapes).filter(([s]) => !SMALL.includes(s) && s !== 'DC').map(([s, { c }]) => `<text x="${c[0] + (NUDGE[s]?.[0] ?? 0)}" y="${c[1] + (NUDGE[s]?.[1] ?? 0)}">${s}</text>`).join('')}</g><g id="gX"></g><g id="gB"></g>`
  boxes(); new ResizeObserver(() => { if (!S.st) boxes() }).observe(svg)   // nobody sees it while a state is open
  const at = e => { const x = e.target.closest?.('[data-s]'); return x && [within(x.dataset.s, now().y), x.dataset.d === undefined ? null : +x.dataset.d] }
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const a = at(e); mark(a, e.target); h.hover(a, e) } })
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mark(); h.hover(null) } })
  svg.addEventListener('pointerdown', e => { const a = at(e); if (a) h.near(a[0]) })
  svg.addEventListener('click', e => { const a = at(e); if (a) h.tap(a, e); else h.hover(null) })
}
// Where each state sits on this map and its outline, for the campaign
export const places = () => Object.fromEntries(Object.entries(shapes).map(([s, { d, c }]) => [s, { d, at: [c[0] + (NUDGE[s]?.[0] ?? 0), c[1] + (NUDGE[s]?.[1] ?? 0)] }]))
let fit = 0; const scale = () => { if (fit) return fit; const r = svg.getBoundingClientRect(), slim = innerWidth <= 640; return fit = Math.min(r.width / 975, r.height / (slim ? 750 : 610)) || 1 }
function boxes() {   // sized in screen pixels, so they stay easy to tap on any window
  const slim = innerWidth <= 640; for (const e of [svg, $('us2')]) e.setAttribute('viewBox', `0 0 975 ${slim ? 750 : 610}`); fit = 0; const k = scale(), touch = matchMedia('(any-pointer:coarse)').matches, l = [...SMALL, ...(now().k === 'P' && now().y > 1960 ? ['DC'] : [])], n = l.length; boxed = l.join()
  const box = (s, x, y, w, h) => `<g class="sm" data-s="${s}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${4 / k}"/><text x="${x + w / 2}" y="${y + h / 2}">${s}</text></g>`
  if (slim) { const w = 975 / n, h = 44 / k; $('gB').innerHTML = l.map((s, i) => box(s, i * w + 4, 744 - h, w - 8, h)).join('') }   // on a phone they sit in a row under the map
  else { const y0 = 250, h = Math.min((touch ? 44 : 24) / k, 340 / n - 3), w = (touch ? 54 : 46) / k; $('gB').innerHTML = l.map((s, i) => box(s, 975 - w, y0 + i * (h + 3), w, h)).join('') }
  if (shapes && hooks) paint(true)
}
// Small numbered squares where one state decides more than one thing: Maine's and Nebraska's districts, and a special Senate race beside the regular one
function extras() {
  const { k } = now(), z = scale(), side = (z < .55 ? 16 : 21) / z, o = []; if (k === 'P' || k === 'S') for (const s of k === 'P' ? ['ME', 'NE'] : Object.keys(STATES)) {
    const l = races(s).filter(r => r.d), [dx, dy] = { ME: [6, -34], NE: [12, 12] }[s] ?? [NUDGE[s]?.[0] ?? 0, (NUDGE[s]?.[1] ?? 0) + 12], c = shapes[s].c, y = c[1] + (s === 'ME' ? -14 : 0) + (s === 'ME' ? -20 : dy) / scale(); l.forEach((r, i) => { const x = Math.min(c[0] + dx, 973 - l.length / 2 * (side + 2)) + (i - l.length / 2) * (side + 2); o.push(`<g class="sq" data-s="${s}" data-d="${r.d}"><rect x="${x - 3}" y="${y - 3}" width="${side + 6}" height="${side + 12}" fill="transparent" stroke="none"/><rect class="q" x="${x}" y="${y}" width="${side}" height="${side}" rx="${3 / scale()}" style="fill:${fill(r)}"/><text x="${x + side / 2}" y="${y + side / 2}" style="font-size:${(z < .55 ? 10.5 : 12) / z}px">${k === 'P' ? r.d : 'S'}</text></g>`) })
  } $('gX').innerHTML = o.join('')
}
// The outline of whatever is under the pointer. A district's is a drawing of its own, over the map: inside it, thousands of other districts would be painted again each time. on: what the pointer is on
let marked = ''
export function mark(a, on) {
  const h = $('gH'); if (!h) return; const { k, y } = now(), one = !!a && a[1] !== null && byDistrict(k), key = a ? a.join() + k + y : ''; if (key === marked) return; marked = key
  h.setAttribute('d', a && !one ? Object.keys(shapes).filter(s => within(s, y) === a[0]).map(s => shapes[s].d).join('') : ''); $('gH2').setAttribute('d', one && (on?.classList.contains('ds') ? on : $('gD').querySelector(`[data-s="${a[0]}"][data-d="${LEG(k) ? shape(a[1]) : a[1]}"]`))?.getAttribute('d') || '')
}

// ---- districts, unpacked from the same small files the state view uses ----
// From the first Congress to the 94th, each version of a state's map is a small file of its own. Later ones share a file for each state, and lines first used in 2026 sit apart: the other states kept the ones from 2024.
const version = async (st, n) => {
  if (n < 95) { const l = (await load('data/past/i.json'))[st]?.findLast(v => v[0] <= n); return l && load(`data/past/${st}-${l[1]}.json`) }
  if (n > 119) { if (REDREW.includes(st)) return (await load('data/lines/2026.json'))[st]; n = 119 } const f = await load(`data/lines/${st}.json`), k = Object.keys(f).find(k => { const [a, b] = k.split('_').map(Number); return n >= a && n <= b }); return k && f[k]
}
export async function lines(st, n) { if (n === undefined) { const { k, y } = now(); if (LEG(k)) { const v = await loadLines(st, k, y); return v && unpack(v) } const q = mapOf(st); if (q) return q.geo; n = congress(y) } const v = await version(st, n); return v && unpack(v) }
export async function whole(st, n) { const { k, y } = now(); if (n === undefined && LEG(k)) { const v = await loadLines(st, k, y); if (v) return rim(v); n = Math.floor(congress(y)) } const v = await version(st, n ?? congress(y)); return v && rim(v) }
// Counties as they were that year: { geo, edge, names }
export async function counties(st, y = now().y) { const l = (await load('data/cty/i.json'))[st]; if (!l) return null; const v = await load(`data/cty/${st}-${l.findLast(a => a <= y) ?? l[0]}.json`); return { geo: unpack(v), edge: rim(v), names: v.n } }
// The outside edge of all the districts together: the borders that only one district touches, joined end to end
export function rim(v) {
  if (v.rim) return v.rim; const [s, t] = v.t, uses = new Map(), ends = new Map(), rings = []; for (const [, k, a] of v.g) for (const p of k === 'M' ? a : [a]) for (const r of p) for (const i of r) { const j = i < 0 ? ~i : i; uses.set(j, (uses.get(j) ?? 0) + 1) }
  const arc = j => { let x = 0, y = 0; return v.a[j].map(([dx, dy]) => [x += dx, y += dy]) }, left = new Map([...uses].filter(([, n]) => n === 1).map(([j]) => [j, arc(j)])), key = p => p.join()
  for (const [j, a] of left) for (const e of new Set([key(a[0]), key(a.at(-1))])) ends.has(e) ? ends.get(e).push(j) : ends.set(e, [j])
  for (const [j, a] of left) { left.delete(j); const r = a.slice(); while (key(r[0]) !== key(r.at(-1))) { const e = key(r.at(-1)), n = ends.get(e).find(i => left.has(i)); if (n === undefined) break; const b = left.get(n); left.delete(n); r.push(...(key(b[0]) === e ? b : b.slice().reverse()).slice(1)) } if (r.length > 3 && key(r[0]) === key(r.at(-1))) rings.push([r.map(([x, y]) => [x * s[0] + t[0], y * s[1] + t[1]])]) }
  return v.rim = { type: 'MultiPolygon', coordinates: rings }
}
export function unpack(v) {
  if (v.geo) return v.geo
  const [s, t] = v.t, arcs = v.a.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * s[0] + t[0], (y += dy) * s[1] + t[1]]) })
  const ring = r => { const o = []; for (const i of r) { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; for (let j = o.length ? 1 : 0; j < a.length; j++) o.push(a[j]) } return o }
  return v.geo = { type: 'FeatureCollection', features: v.g.map(([d, k, a]) => ({ type: 'Feature', id: d, properties: { d }, geometry: { type: 'MultiPolygon', coordinates: (k === 'M' ? a : [a]).map(p => p.map(ring)) } })) }
}
// The country laid flat the way the states' outlines are: an Albers cone for the lower 48, and one each for Alaska and Hawaii. turn: the meridian in the middle
const rad = Math.PI / 180, cone = (turn, cx, cy, a, b, k, tx, ty) => { const s = Math.sin(a * rad), n = (s + Math.sin(b * rad)) / 2, c = 1 + s * (2 * n - s), r0 = Math.sqrt(c) / n, raw = (x, y) => { const r = Math.sqrt(c - 2 * n * Math.sin(y * rad)) / n, t = x * rad * n; return [r * Math.sin(t), r0 - r * Math.cos(t)] }, [ox, oy] = raw(cx, cy); return (lon, lat) => { const x = lon + turn, [p, q] = raw(x > 180 ? x - 360 : x < -180 ? x + 360 : x, lat); return [tx + k * (p - ox), ty - k * (q - oy)] } }
const FLAT = { AK: cone(154, -2, 58.5, 55, 65, 455, 88.4, 566.3), HI: cone(157, -3, 19.9, 8, 18, 1300, 221, 580.6), US: cone(96, -.6, 38.7, 29.5, 45.5, 1300, 487.5, 305) }
// A line as whole tenths of a unit. Points closer together than the eye can tell are left out, but never an end, so neighbors still meet
const thin = (l, to) => { const o = [], z = l.length - 1; let a = 0, b = 0; for (let i = 0; i <= z; i++) { const [x, y] = to(l[i][0], l[i][1]), p = Math.round(x * 10), q = Math.round(y * 10); if (!i || i === z || Math.abs(p - a) + Math.abs(q - b) > 2) { o.push(p, q); a = p; b = q } } return o }
const pen = l => { if (l.length < 8) return ''; let o = `M${l[0] / 10} ${l[1] / 10}l`; for (let i = 2; i < l.length; i += 2) { const x = l[i] - l[i - 2], y = l[i + 1] - l[i - 1]; if (x || y) o += `${x / 10} ${y / 10} ` } return o + 'z' }
// Every district of one version of a state's lines, as [number, outline]
function flatten(st, v) {
  const [s, t] = v.t, to = FLAT[st] ?? FLAT.US, arcs = v.a.map(a => { let x = 0, y = 0; return thin(a.map(([dx, dy]) => [(x += dx) * s[0] + t[0], (y += dy) * s[1] + t[1]]), to) }), back = []
  const turned = i => back[i] ??= (() => { const a = arcs[i], o = new Array(a.length); for (let j = 0, k = a.length - 2; k >= 0; j += 2, k -= 2) { o[j] = a[k]; o[j + 1] = a[k + 1] } return o })(), ring = r => { const o = []; for (const i of r) { const a = i < 0 ? turned(~i) : arcs[i]; for (let j = o.length ? 2 : 0; j < a.length; j++) o.push(a[j]) } return pen(o) }
  return v.g.map(([d, k, a]) => [d, (k === 'M' ? a : [a]).map(p => p.map(ring).join('')).join('')])
}
const flatShapes = (st, g) => g.features.map(f => [f.properties.d, f.geometry.coordinates.map(p => p.map(r => pen(thin(r, FLAT[st] ?? FLAT.US))).join('')).join('')])   // a map he drew
// The newest two maps are ready made, in one file each (build/flat.mjs)
export const flat = async (n, own) => { const all = n > 118 ? await load(`data/flat/${n}.json`).catch(() => null) : null; return Object.fromEntries(await Promise.all(Object.keys(STATES).map(async s => { const q = own && mapOf(s); if (q) return [s, flatShapes(s, q.geo)]; if (all) return [s, all[s]]; const v = await version(s, n).catch(() => null); return [s, v ? flatten(s, v) : []] }))) }
let shown = null
async function districts() {
  const tag = () => LEG(now().k) ? now().k + Object.keys(STATES).map(s => from(s, now().k, now().y)).join() : `${now().y}|${now().chart?.m ? Object.keys(STATES).map(s => mapOf(s)?.t ?? '').join() : ''}`, y = tag(); if (shown === y) return; const [all, lost] = LEG(now().k) ? await flatLines(now().k, now().y) : [await flat(congress(now().y), true)]; if (y !== tag() || shown === y) return
  $('gD').classList.toggle('fine', LEG(now().k)); $('gD').innerHTML = (LEG(now().k) ? Object.keys(STATES).map(s => [s, all[s] ?? [[0, shapes[s].d]]]) : Object.entries(all)).map(([s, l]) => l.map(([d, p]) => `<path class="ds" data-s="${s}" data-d="${d}" d="${p}"/>`).join('')).join(''); shown = lost ? null : y; if (lost) say('Every district of that election needs the internet the first time')   // a state whose lines nobody has stays in one piece
}
export async function paint(quick) {
  marked = null   // its shapes may be other ones now, so the next move draws the outline again
  if (!$('gS')) return; const { k, y } = now(), byD = byDistrict(k) && S.set.national === 'districts', leg = LEG(k), stripes = S.set.flips && !S.cmp; let f = ''; if (!quick && boxed.includes('DC') !== (k === 'P' && y > 1960)) return boxes()
  if (S.set.relief && !$('gR').hasAttribute('href')) $('gR').setAttribute('href', 'data/relief.webp'); $('gR').style.display = S.set.relief ? '' : 'none'; $('gS').style.display = byD ? 'none' : ''; $('gT').style.display = byD ? 'none' : ''; $('gX').style.display = byD ? 'none' : ''
  const g = $('gD'); byD ? g.removeAttribute('hidden') : g.setAttribute('hidden', ''); g.style.display = byD ? '' : 'none'; const tint = {}; for (const s in shapes) tint[s] = stateFill(s)
  for (const e of svg.querySelectorAll('.st')) e.style.fill = tint[e.dataset.s]
  for (const e of svg.querySelectorAll('.sm rect')) e.style.fill = tint[e.parentNode.dataset.s]
  if (!byD) { extras(); if (!byDistrict(k) && stripes) for (const s in shapes) if (main(within(s, y))?.flip) f += `<path d="${shapes[s].d}"/>` }
  if (byD && !quick) { await districts(); const c = {}, one = {}; if (leg) for (const s in STATES) { const on = {}; if (S.set.heldLeg && !S.cmp) for (const r of held(s)) c[s + shape(r.d)] = r; for (const r of races(s)) (on[shape(r.d)] ??= []).push(r); for (const g in on) c[s + g] = together(on[g]) } else for (const s in STATES) { const l = races(s); for (const r of l) c[s + r.d] = r; if (l.length === 1) one[s] = l[0] } for (const e of g.children) { const r = c[e.dataset.s + e.dataset.d] ?? one[e.dataset.s]; e.style.fill = r ? fill(r) : leg && e.dataset.d === '0' ? tint[e.dataset.s] : '#2f3036'; if (r?.flip && stripes) f += `<path d="${e.getAttribute('d')}"/>` } }
  $('gF').innerHTML = f; coat()
}
// ---- the country in a look ----
// The states or districts go onto a canvas in flat colors, and atelier.js paints over them, as it does on a state's own map. The svg on top keeps the names, the taps and the small states
// What's painted now, as a picture, for the next visit. dressed: once the painting, if there is one, is up
export const portrait = async () => document.body.classList.contains('painted') && easel?.c ? new Promise(r => easel.c.toBlob(r, 'image/webp', .8)) : null
export const dressed = async () => {
  if (S.set.relief) await new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = 'data/relief.webp' })
  for (let i = 0; i < 150 && LOOK().live && easel !== 0 && !S.st && !document.body.classList.contains('painted'); i++) await new Promise(requestAnimationFrame) }
let easel = null, busy = 0; const coat = () => { if (!busy) busy = requestAnimationFrame(() => { busy = 0; brush().catch(e => { console.warn('The country keeps its plain colors.', e.message); easel = 0; bare() }) }) }, bare = () => { document.body.classList.remove('painted'); easel?.c.setAttribute('hidden', '') }
async function brush() {
  const L = LOOK(), st = $('stage'); if (!L.live || S.st || easel === 0 || !st.clientWidth) return bare(); const m = await import('./atelier.js')
  if (!easel) { const c = document.createElement('canvas'), gl = c.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) { easel = 0; return bare() } c.id = 'usArt'; c.setAttribute('aria-hidden', 'true'); st.prepend(c); c.addEventListener('webglcontextlost', () => { c.remove(); if (easel?.c === c) easel = null; setTimeout(coat, 1500) }); const p = document.createElement('canvas'); easel = { c, gl, s: m.studio(gl), p, x: p.getContext('2d') } }
  if (S.st || LOOK().id !== L.id) return; const { c, gl, s, p, x } = easel, w = st.clientWidth, h = st.clientHeight, r = Math.min(2, devicePixelRatio || 1, Math.sqrt(3e6 / (w * h))), W = Math.round(w * r), H = Math.round(h * r), step = r > 1.3 ? 2 : 1, box = svg.getBoundingClientRect(), at = st.getBoundingClientRect(), tall = svg.viewBox.baseVal.height, k = Math.min(box.width / 975, box.height / tall), dx = box.x - at.x + (box.width - 975 * k) / 2, dy = box.y - at.y + (box.height - tall * k) / 2
  if (c.width !== W || c.height !== H) { c.width = p.width = W; c.height = p.height = H } x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = 'rgb(1,2,3)'; x.fillRect(0, 0, W, H); x.setTransform(k * r, 0, 0, k * r, dx * r, dy * r)
  const list = $('gD').style.display === 'none' ? svg.querySelectorAll('.st') : $('gD').children; let i = 0; for (const e of list) { const f = e.style.fill, q = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(f); x.fillStyle = hair(q ? '#' + q.slice(1).map(v => (+v).toString(16).padStart(2, '0')).join('') : f, i++); x.fill(paths.get(e) ?? keepPath(e)) }
  s.size(W, H, step); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tex.dry); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, p); gl.bindTexture(gl.TEXTURE_2D, s.tex.wet); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, p); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); s.pour(step, r, 1); s.measure(step); s.paint({ look: L.id, ratio: r, step, strong: .86, at: [700, 420] })
  c.removeAttribute('hidden'); const v = svg.style; v.setProperty('--lab', L.label[0]); v.setProperty('--halo', L.label[1]); v.setProperty('--line', L.line); v.setProperty('--thin', L.edge[0] * .9); v.setProperty('--face', `"${L.face[0]}"`); v.setProperty('--size', L.size ?? 1); document.body.classList.add('painted'); lettering(L).catch(() => 0)
}
const paths = new WeakMap(), keepPath = e => { const p = new Path2D(e.getAttribute('d')); paths.set(e, p); return p }
addEventListener('look', () => { if (shapes && hooks) coat() })
export { ASPECT }
