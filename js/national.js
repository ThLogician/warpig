// The flat national map: states or districts over shaded relief, with small-state buttons.
import { S, STATES, FIPS, REDREW, load, races, seats, stateFill, fill, congress, id } from './model.js'
import { geoAlbersUsa, geoPath, feature, mesh } from '../lib/geo.js'
import { $ } from './ui.js'
const svg = $('us'), path = geoPath(), SMALL = ['NH', 'VT', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD'], ASPECT = 975 / 610
const NUDGE = { LA: [-10, 0], FL: [14, 4], MI: [12, 24], ID: [0, 16], KY: [8, 2], CA: [-8, 0], WV: [-4, 5], HI: [-14, -12], AK: [0, -4], MN: [-4, 0], VA: [8, 3], NY: [4, 0], TN: [0, 1], OK: [8, 0] }
let shapes, hooks
export async function setup(h) {
  hooks = h; const t = await load('data/states.json'), list = feature(t, t.objects.states).features.filter(f => FIPS[f.id]); shapes = {}
  for (const f of list) shapes[FIPS[f.id]] = { d: path(f), c: path.centroid(f) }
  svg.innerHTML = `<defs><pattern id="flip" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.5" height="7" fill="#000" opacity=".28"/></pattern></defs><g id="gS">${Object.entries(shapes).map(([s, x]) => `<path class="st" data-s="${s}" d="${x.d}"/>`).join('')}</g><g id="gD" hidden></g><g id="gF" fill="url(#flip)" style="pointer-events:none"></g><image href="data/relief.webp" width="975" height="610" style="pointer-events:none" id="gR"/><path class="ln" d="${path(mesh(t, t.objects.states, (a, b) => a !== b))}"/><path class="on" id="gH"/><g id="gT">${Object.entries(shapes).filter(([s]) => !SMALL.includes(s)).map(([s, { c }]) => `<text x="${c[0] + (NUDGE[s]?.[0] ?? 0)}" y="${c[1] + (NUDGE[s]?.[1] ?? 0)}">${s}</text>`).join('')}</g><g id="gB"></g>`
  boxes(); new ResizeObserver(boxes).observe(svg)
  const at = e => { const x = e.target.closest?.('[data-s]'); return x && [x.dataset.s, x.dataset.d === undefined ? null : +x.dataset.d] }
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const a = at(e); mark(a); h.hover(a, e) } })
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mark(); h.hover(null) } })
  svg.addEventListener('click', e => { const a = at(e); if (a) h.tap(a, e); else h.hover(null) })
}
function boxes() {   // sized in screen pixels, so they stay easy to tap on any window
  const r = svg.getBoundingClientRect(), slim = innerWidth <= 640; svg.setAttribute('viewBox', `0 0 975 ${slim ? 750 : 610}`); const k = Math.min(r.width / 975, r.height / (slim ? 750 : 610)) || 1, touch = matchMedia('(any-pointer:coarse)').matches
  if (slim) { const w = 975 / 8, h = 44 / k; $('gB').innerHTML = SMALL.map((s, i) => `<g class="sm" data-s="${s}"><rect x="${i * w + 4}" y="${744 - h}" width="${w - 8}" height="${h}" rx="${4 / k}"/><text x="${(i + .5) * w}" y="${744 - h / 2}">${s}</text></g>`).join(''); if (shapes && hooks) paint(true); return }   // on a phone they sit in a row under the map
  const h = Math.min((touch ? 44 : 24) / k, 340 / 8 - 3), w = (touch ? 54 : 46) / k, x = 975 - w, y0 = 250
  $('gB').innerHTML = SMALL.map((s, i) => `<g class="sm" data-s="${s}"><rect x="${x}" y="${y0 + i * (h + 3)}" width="${w}" height="${h}" rx="${4 / k}"/><text x="${x + w / 2}" y="${y0 + i * (h + 3) + h / 2}">${s}</text></g>`).join(''); if (shapes && hooks) paint(true)
}
export function mark(a) { const h = $('gH'); if (h) h.setAttribute('d', !a ? '' : a[1] === null ? shapes[a[0]].d : $('gD').querySelector(`[data-s="${a[0]}"][data-d="${a[1]}"]`)?.getAttribute('d') ?? '') }

// ---- districts, unpacked from the same small files the state view uses ----
const proj = geoAlbersUsa().scale(1300).translate([487.5, 305]), geo = geoPath(proj)
// Lines first used in 2026 sit in a file of their own. The other states kept the ones from 2024.
const version = async (st, n) => { if (n > 119) { if (REDREW.includes(st)) return (await load('data/lines/2026.json'))[st]; n = 119 } const f = await load(`data/lines/${st}.json`), k = Object.keys(f).find(k => { const [a, b] = k.split('_').map(Number); return n >= a && n <= b }); return k && f[k] }
export async function lines(st, n = congress(S.year)) { const v = await version(st, n); return v && unpack(v) }
export async function whole(st, n = congress(S.year)) { const v = await version(st, n); return v && rim(v) }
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
  const y = S.year, all = await Promise.all(Object.keys(STATES).map(async s => [s, await lines(s, congress(y))])); if (y !== S.year || shown === y) return
  // the projection expects outer rings to run clockwise
  const turn = g => ({ type: 'MultiPolygon', coordinates: g.coordinates.map(p => p.map((r, i) => { let a = 0; for (let j = 0, k = r.length - 1; j < r.length; k = j++) a += (r[j][0] - r[k][0]) * (r[j][1] + r[k][1]); return (a > 0) === (i === 0) ? r : r.slice().reverse() })) })
  $('gD').innerHTML = all.map(([s, g]) => g ? g.features.map(f => `<path class="ds" data-s="${s}" data-d="${f.properties.d}" d="${geo(turn(f.geometry)) ?? ''}"/>`).join('') : '').join(''); shown = y
}
export async function paint(quick) {
  const byD = S.set.national === 'districts'; let f = ''; if (!$('gS')) return
  $('gR').style.display = S.set.relief ? '' : 'none'; $('gS').style.display = byD ? 'none' : ''; $('gT').style.display = byD ? 'none' : ''
  const g = $('gD'); byD ? g.removeAttribute('hidden') : g.setAttribute('hidden', ''); g.style.display = byD ? '' : 'none'
  for (const e of svg.querySelectorAll('.st')) e.style.fill = stateFill(e.dataset.s)
  for (const e of svg.querySelectorAll('.sm rect')) e.style.fill = stateFill(e.parentNode.dataset.s)
  if (byD && !quick) { await districts(); const c = {}; for (const s in STATES) for (const r of races(s)) c[s + r.d] = r; const one = {}; for (const s in STATES) { const l = races(s); if (l.length === 1) one[s] = l[0] } for (const e of g.children) { const r = c[e.dataset.s + e.dataset.d] ?? one[e.dataset.s]; e.style.fill = r ? fill(r) : '#333'; if (r?.flip && S.set.flips) f += `<path d="${e.getAttribute('d')}"/>` } }
  $('gF').innerHTML = f
}
export { seats, id, ASPECT }
