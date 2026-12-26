// The flat national map: states or districts over shaded relief, with small-state buttons. Also the lines every state view is drawn from: districts since 1789, and counties as they were.
import { S, STATES, FIPS, load, congress } from './model.js'
import { now, races, main, stateFill, fill, REDREW, within, mapOf } from './results.js'
import { geoAlbersUsa, geoPath, feature, mesh } from '../lib/geo.js'
import { $ } from './ui.js'
import { LOOK, hair, lettering } from './looks.js'
const svg = $('us'), path = geoPath(), SMALL = ['NH', 'VT', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD'], ASPECT = 975 / 610, AREA = { ...FIPS, 11: 'DC' }
const NUDGE = { LA: [-10, 0], FL: [14, 4], MI: [12, 24], ID: [0, 16], KY: [8, 2], CA: [-8, 0], WV: [-4, 5], HI: [-14, -12], AK: [0, -4], MN: [-4, 0], VA: [8, 3], NY: [4, 0], TN: [0, 1], OK: [8, 0] }
let shapes, hooks, boxed = ''
export async function setup(h) {
  hooks = h; const t = await load('data/states.json'), list = feature(t, t.objects.states).features.filter(f => AREA[f.id]); shapes = {}
  for (const f of list) shapes[AREA[f.id]] = { d: path(f), c: path.centroid(f) }
  svg.innerHTML = `<defs><pattern id="flip" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.5" height="7" fill="#000" opacity=".28"/></pattern></defs><g id="gS">${Object.entries(shapes).map(([s, x]) => `<path class="st" data-s="${s}" d="${x.d}"/>`).join('')}</g><g id="gD" hidden></g><g id="gF" fill="url(#flip)" style="pointer-events:none"></g><image href="data/relief.webp" width="975" height="610" style="pointer-events:none" id="gR"/><path class="ln" d="${path(mesh(t, t.objects.states, (a, b) => a !== b))}"/><path class="on" id="gH"/><g id="gT">${Object.entries(shapes).filter(([s]) => !SMALL.includes(s) && s !== 'DC').map(([s, { c }]) => `<text x="${c[0] + (NUDGE[s]?.[0] ?? 0)}" y="${c[1] + (NUDGE[s]?.[1] ?? 0)}">${s}</text>`).join('')}</g><g id="gX"></g><g id="gB"></g>`
  boxes(); new ResizeObserver(boxes).observe(svg)
  const at = e => { const x = e.target.closest?.('[data-s]'); return x && [within(x.dataset.s, now().y), x.dataset.d === undefined ? null : +x.dataset.d] }
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const a = at(e); mark(a); h.hover(a, e) } })
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mark(); h.hover(null) } })
  svg.addEventListener('click', e => { const a = at(e); if (a) h.tap(a, e); else h.hover(null) })
}
// Where each state sits on this map and its outline, for the campaign
export const places = () => Object.fromEntries(Object.entries(shapes).map(([s, { d, c }]) => [s, { d, at: [c[0] + (NUDGE[s]?.[0] ?? 0), c[1] + (NUDGE[s]?.[1] ?? 0)] }]))
const scale = () => { const r = svg.getBoundingClientRect(), slim = innerWidth <= 640; return Math.min(r.width / 975, r.height / (slim ? 750 : 610)) || 1 }
function boxes() {   // sized in screen pixels, so they stay easy to tap on any window
  const slim = innerWidth <= 640; svg.setAttribute('viewBox', `0 0 975 ${slim ? 750 : 610}`); const k = scale(), touch = matchMedia('(any-pointer:coarse)').matches, l = [...SMALL, ...(now().k === 'P' && now().y > 1960 ? ['DC'] : [])], n = l.length; boxed = l.join()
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
export function mark(a) { const h = $('gH'); if (h) h.setAttribute('d', !a ? '' : a[1] === null || now().k !== 'H' ? Object.keys(shapes).filter(s => within(s, now().y) === a[0]).map(s => shapes[s].d).join('') : $('gD').querySelector(`[data-s="${a[0]}"][data-d="${a[1]}"]`)?.getAttribute('d') ?? '') }

// ---- districts, unpacked from the same small files the state view uses ----
const proj = geoAlbersUsa().scale(1300).translate([487.5, 305]), geo = geoPath(proj)
// From the first Congress to the 94th, each version of a state's map is a small file of its own. Later ones share a file for each state, and lines first used in 2026 sit apart: the other states kept the ones from 2024.
const version = async (st, n) => {
  if (n < 95) { const l = (await load('data/past/i.json'))[st]?.findLast(v => v[0] <= n); return l && load(`data/past/${st}-${l[1]}.json`) }
  if (n > 119) { if (REDREW.includes(st)) return (await load('data/lines/2026.json'))[st]; n = 119 } const f = await load(`data/lines/${st}.json`), k = Object.keys(f).find(k => { const [a, b] = k.split('_').map(Number); return n >= a && n <= b }); return k && f[k]
}
export async function lines(st, n) { if (n === undefined) { const q = mapOf(st); if (q) return q.geo; n = congress(now().y) } const v = await version(st, n); return v && unpack(v) }
export async function whole(st, n = congress(now().y)) { const v = await version(st, n); return v && rim(v) }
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
let shown = null
async function districts() {
  const tag = () => `${now().y}|${now().chart?.m ? Object.keys(STATES).map(s => mapOf(s)?.t ?? '').join() : ''}`, y = tag(); if (shown === y) return; const all = await Promise.all(Object.keys(STATES).map(async s => [s, await lines(s).catch(() => null)])); if (y !== tag() || shown === y) return
  // the projection expects outer rings to run clockwise
  const turn = g => ({ type: 'MultiPolygon', coordinates: g.coordinates.map(p => p.map((r, i) => { let a = 0; for (let j = 0, k = r.length - 1; j < r.length; k = j++) a += (r[j][0] - r[k][0]) * (r[j][1] + r[k][1]); return (a > 0) === (i === 0) ? r : r.slice().reverse() })) })
  $('gD').innerHTML = all.map(([s, g]) => g ? g.features.map(f => `<path class="ds" data-s="${s}" data-d="${f.properties.d}" d="${geo(turn(f.geometry)) ?? ''}"/>`).join('') : '').join(''); shown = y
}
export async function paint(quick) {
  if (!$('gS')) return; const { k, y } = now(), byD = k === 'H' && S.set.national === 'districts', stripes = S.set.flips && !S.cmp; let f = ''; if (!quick && boxed.includes('DC') !== (k === 'P' && y > 1960)) return boxes()
  $('gR').style.display = S.set.relief ? '' : 'none'; $('gS').style.display = byD ? 'none' : ''; $('gT').style.display = byD ? 'none' : ''; $('gX').style.display = byD ? 'none' : ''
  const g = $('gD'); byD ? g.removeAttribute('hidden') : g.setAttribute('hidden', ''); g.style.display = byD ? '' : 'none'; const tint = {}; for (const s in shapes) tint[s] = stateFill(s)
  for (const e of svg.querySelectorAll('.st')) e.style.fill = tint[e.dataset.s]
  for (const e of svg.querySelectorAll('.sm rect')) e.style.fill = tint[e.parentNode.dataset.s]
  if (!byD) { extras(); if (k !== 'H' && stripes) for (const s in shapes) if (main(within(s, y))?.flip) f += `<path d="${shapes[s].d}"/>` }
  if (byD && !quick) { await districts(); const c = {}, one = {}; for (const s in STATES) { const l = races(s); for (const r of l) c[s + r.d] = r; if (l.length === 1) one[s] = l[0] } for (const e of g.children) { const r = c[e.dataset.s + e.dataset.d] ?? one[e.dataset.s]; e.style.fill = r ? fill(r) : '#2f3036'; if (r?.flip && stripes) f += `<path d="${e.getAttribute('d')}"/>` } }
  $('gF').innerHTML = f; coat()
}
// ---- the country in a look ----
// The states or districts go onto a canvas in flat colors, and atelier.js paints over them, as it does on a state's own map. The svg on top keeps the names, the taps and the small states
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
