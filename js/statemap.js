// One state on real terrain. Knows the camera, the land and the lines, but nothing about votes or drawing.
import * as gl from '../lib/maplibre-gl.js'
import { feature, mesh, merge } from '../lib/geo.js'
import { S, FIPS, load, keep } from './model.js'
import { MapControls } from './controls.js'
import { $ } from './ui.js'
import { LOOK } from './looks.js'
gl.setWorkerUrl(new URL('../lib/maplibre-gl-worker.js', import.meta.url).href)
export let map, controls, on = {}
let home, three = false, up = false, shipped, flatTile, slow = 0, now = 'VA', measuring = false
const EMPTY = { type: 'FeatureCollection', features: [] }, REMOTE = 'https://tiles.mapterhorn.com/'
const flat = async () => { if (!flatTile) { const c = new OffscreenCanvas(512, 512), x = c.getContext('2d'); x.fillStyle = 'rgb(128,0,0)'; x.fillRect(0, 0, 512, 512); flatTile = await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer() } return flatTile.slice(0) }
const where = k => shipped?.has(k) ? new URL(`data/terrain/${k}.webp`, document.baseURI).href : `${REMOTE}${k.replaceAll('-', '/')}.webp`
// Virginia's mountains ship with the app. Everywhere else comes from Mapterhorn and is kept after the first look.
gl.addProtocol('dem', async (q, abort) => {
  const r = await fetch(where(q.url.slice(6)), { signal: abort.signal })
  if (r.status === 404) return { data: await flat() }          // open sea
  if (!r.ok) throw Error('no terrain')
  return { data: await r.arrayBuffer() }
})
// Contour lines and ridgelines are drawn from the same height tiles by a background worker, so they cover every state
let artist, asked = 0; const waiting = new Map()
function ask(q, move) {
  if (!artist) { artist = new Worker(new URL('./topo.js', import.meta.url)); artist.onmessage = ({ data: d }) => { const w = waiting.get(d.id); waiting.delete(d.id); d.bad ? w?.[1](Error(d.bad)) : w?.[0](d.out) } }
  return new Promise((ok, no) => { waiting.set(++asked, [ok, no]); artist.postMessage({ ...q, id: asked }, move) })
}
gl.addProtocol('topo', async q => { const [k, f] = q.url.slice(7).split('/'), [z, , y] = k.split('-').map(Number); return { data: await ask({ url: where(k), z, y, contours: f[0] === '1', ridges: f[1] === '1', gap: ({ 2: 4000, 3: 2000, 4: 2000, 5: 1000, 6: 1000, 7: 500, 8: 500, 9: 200, 10: 100, 11: 100 }[z] ?? 50) / +f.slice(2) }) } })
// Lowest and highest land in each state, in feet
const LAND = Object.fromEntries('AK0-20235 AL0-2408 AR59-2725 AZ79-12630 CA0-14491 CO3366-14432 CT0-2451 DE0-449 FL0-433 GA0-4782 HI0-13791 IA486-1663 ID725-12656 IL256-1227 IN335-1250 KS702-4040 KY257-4139 LA0-489 MA0-3491 MD0-3368 ME0-5264 MI571-2013 MN597-2297 MO112-1772 MS0-748 MT1870-12733 NC0-6681 ND778-3461 NE846-5428 NH0-6283 NJ0-1803 NM2877-13156 NV482-13130 NY0-5336 OH223-1547 OK302-4975 OR0-11234 PA0-3210 RI0-810 SC0-3550 SD965-7175 TN177-6644 TX0-8630 UT2428-13447 VA0-5729 VT92-4391 WA0-14408 WI407-1947 WV167-4864 WY3153-13798'.split(' ').map(s => [s.slice(0, 2), s.slice(2).split('-').map(Number)]))
const RAMP = [[0, '#2c5a44'], [.03, '#3f7350'], [.09, '#6f955b'], [.18, '#a9a866'], [.32, '#bd9a5e'], [.5, '#a06f47'], [.72, '#86695c'], [.88, '#a79d97'], [1, '#efebe5']]
const light = () => S.set.quality === 'light' || S.set.quality === 'auto' && slow > 0
const ratio = () => Math.min(devicePixelRatio || 1, light() ? 1 : S.set.quality === 'full' ? 3 : 2)
export async function setup() {
  if (map) return
  shipped = new Set(await load('data/terrain/index.json'))
  const src = data => ({ type: 'geojson', data: data ?? EMPTY, tolerance: .2, buffer: 64 })
  map = new gl.Map({
    container: 'map', interactive: false, attributionControl: false, maxPitch: 78, fadeDuration: 0, pixelRatio: ratio(), canvasContextAttributes: { antialias: false, preserveDrawingBuffer: false }, center: [-79, 37.7], zoom: 6, renderWorldCopies: false,
    style: {
      version: 8, sources: {
        dem: { type: 'raster-dem', tiles: ['dem://{z}-{x}-{y}'], tileSize: 512, encoding: 'terrarium', maxzoom: 12, minzoom: 2 }, hills: { type: 'raster-dem', tiles: ['dem://{z}-{x}-{y}'], tileSize: 512, encoding: 'terrarium', maxzoom: 12, minzoom: 2 },
        topo: { type: 'raster', tiles: ['topo://{z}-{x}-{y}/001'], tileSize: 512, minzoom: 2, maxzoom: 12 }, water: src(), towns: src(), cnames: src(), city: src(), pins: src(), over: src(), dots: src(),
        land: src(), area: { ...src(), promoteId: 'd' }, units: src(), lines: src(), fine: src(), county: src(), mask: src(), extra: src(), other: src(), names: src() },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#000' } },
        { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#6f7178', 'fill-antialias': false } },
        { id: 'tint', type: 'color-relief', source: 'hills', layout: { visibility: 'none' }, paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], 0, '#2c5a44', 1700, '#efebe5'], 'color-relief-opacity': 1 } },
        { id: 'area', type: 'fill', source: 'area', paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], '#6C6E74'], 'fill-opacity': .78, 'fill-antialias': false } },
        { id: 'units', type: 'fill', source: 'units', layout: { visibility: 'none' }, paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], '#6C6E74'], 'fill-opacity': .78, 'fill-antialias': false } },
        { id: 'hills', type: 'hillshade', source: 'hills', paint: { 'hillshade-exaggeration': .85, 'hillshade-shadow-color': 'rgba(0,0,0,.75)', 'hillshade-highlight-color': 'rgba(255,255,255,.5)', 'hillshade-accent-color': 'rgba(0,0,0,.35)' } },
        { id: 'flip', type: 'fill', source: 'area', filter: ['==', ['get', 'd'], -1], paint: { 'fill-pattern': 'flip' } },
        { id: 'topo', type: 'raster', source: 'topo', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0 } },
        { id: 'water', type: 'fill', source: 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#0c1c2b', 'fill-opacity': .9 } },
        { id: 'streams', type: 'line', source: 'water', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#4d93bd', 'line-opacity': 0, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, .7, 9, 1.6, 12, 3] } },
        { id: 'dots', type: 'circle', source: 'dots', paint: { 'circle-color': ['match', ['get', 'g'], 1, '#d8d2c2', 2, '#e8a33c', 3, '#35b8a4', 4, '#c58be0', '#e5df55'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 1.05, 9, 2, 12, 3.6] } },
        { id: 'fine', type: 'line', source: 'fine', minzoom: 7.5, layout: { visibility: 'none' }, paint: { 'line-color': '#000', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 7.5, .12, 10, .45], 'line-width': .7 } },
        { id: 'county', type: 'line', source: 'county', paint: { 'line-color': '#000', 'line-opacity': .4, 'line-width': 1 } },
        { id: 'city', type: 'line', source: 'city', paint: { 'line-color': '#ffe9c4', 'line-opacity': .75, 'line-width': 1.1 } },
        { id: 'extra', type: 'line', source: 'extra', paint: { 'line-color': '#fff', 'line-width': 1.6 } },
        { id: 'glow', type: 'line', source: 'lines', layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 8, 'line-blur': 6, 'line-opacity': .7 } },
        { id: 'lines', type: 'line', source: 'lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#101116', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.8, 10, 3.6] } },
        { id: 'other', type: 'line', source: 'other', layout: { 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 2.2, 'line-dasharray': [2.5, 1.6] } },
        { id: 'pick', type: 'line', source: 'area', filter: ['==', ['get', 'd'], -1], paint: { 'line-color': '#fff', 'line-width': 2.6 } },
        { id: 'over', type: 'line', source: 'over', layout: { 'line-join': 'round' }, paint: { 'line-color': '#7fe0ff', 'line-width': 1.8 } },
        { id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#000', 'fill-antialias': false } },
        { id: 'cnames', type: 'symbol', source: 'cnames', minzoom: 7.4, layout: { 'icon-image': ['get', 'i'], 'icon-padding': 3 } },
        { id: 'towns', type: 'symbol', source: 'towns', layout: { 'icon-image': ['get', 'i'], 'icon-anchor': ['case', ['has', 'e'], 'right', 'left'], 'icon-offset': ['case', ['has', 'e'], ['literal', [6, 0]], ['literal', [-6, 0]]], 'icon-padding': 2, 'symbol-sort-key': ['get', 'k'] } },
        { id: 'pins', type: 'symbol', source: 'pins', layout: { 'icon-image': ['get', 'i'], 'icon-anchor': 'left', 'icon-offset': [-10, 0], 'icon-allow-overlap': true } },
        { id: 'names', type: 'symbol', source: 'names', layout: { 'icon-image': ['get', 'i'], 'icon-padding': 1, 'symbol-sort-key': ['get', 'k'], 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport' } },
      ],
    },
  })
  map.on('error', e => { if (location.search.includes('test')) console.log('MAP', e.error?.message) })                 // a missing tile keeps the coarser one on screen
  const type = Promise.all(['700 34px Cabin', '400 25px Cabin'].map(f => document.fonts.load(f))).catch(() => 0)
  map.setMissingStyleImageResolver(async n => { await type; if (map.hasImage(n)) return; if (n === 'flip') { const s = 16, d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if ((x + y) % s < s / 2) d[(y * s + x) * 4 + 3] = 75; map.addImage(n, { width: s, height: s, data: d }, { pixelRatio: 2 }) } else if (n[1] === ':') map.addImage(n, tag(n.slice(2), n[0]), { pixelRatio: 2 }) })
  await new Promise(r => map.once('style.load', r))
  const el = $('map')
  controls = new MapControls(el, {
    tap: (p, sel) => { on.tap?.(p, sel); here(p) }, paintStart: p => on.paintStart?.(p), paintMove: p => on.paintMove?.(p), paintEnd: () => on.paintEnd?.(), paintCancel: () => on.paintCancel?.(), paintCount: () => on.paintCount?.() ?? 0,
    move: (dx, dy) => { stopFlight(); map.panBy([-dx, -dy], { duration: 0 }) }, zoom: (by, p) => { stopFlight(); zoom(by, p) },
    hold: p => on.hold?.(p), hover: p => { on.hover?.(p); here(p) }, leave: () => { on.leave?.(); $('alt').textContent = '' }, kind: k => on.kind?.(k), settle: () => {},
  }, { drawing: false, twoFingers: S.set.move === 'two', swipe: S.set.swipe })
  new ResizeObserver(() => map.resize()).observe(el); let seenAt; map.on('moveend', () => { if (measuring) return; const k = `${map.getZoom().toFixed(2)} ${map.getBearing().toFixed()} ${map.getPitch().toFixed()}`; if (k !== seenAt) { seenAt = k; if (labels.length < 20) spread() } })
  let last = 0, busy = 0; map.on('render', () => { const t = performance.now(); if (three && last && t - last < 400) { busy = busy * .9 + (t - last) * .1; if (busy > 55 && S.set.quality === 'auto' && !slow) { slow = 1; map.setPixelRatio(ratio()) } } last = t })
}
export function zoom(by, p, ms = 0) { const z = Math.max(home ? home.zoom - .4 : 4, Math.min(16, map.getZoom() + Math.log2(by))); map.easeTo({ zoom: z, duration: ms, ...(p ? { around: map.unproject([p.x, p.y]) } : {}) }) }
export const middle = () => ({ x: $('map').clientWidth / 2, y: $('map').clientHeight / 2 })
// Labels are drawn once each: n district, t town, c county, p landmark
const LABEL = { n: ['700 34px', 'label', 9, 0], t: ['400 25px', 'town', 6, 16], u: ['400 25px', 'town', 6, 16], c: ['400 23px', 'cname', 6, 0], p: ['700 25px', 'label', 7, 24] }
function tag(t, k) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), [size, who, halo, dot] = LABEL[k], [ink, edge] = LOOK()[who], f = `${size} Cabin, sans-serif`; x.font = f; c.width = Math.ceil(x.measureText(t).width) + 16 + dot; c.height = k === 'n' ? 46 : 36
  const X = c.width / 2 + (k === 'u' ? -dot : dot) / 2, Y = c.height / 2 + 1; x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = halo; x.strokeStyle = edge; x.strokeText(t, X, Y); x.fillStyle = ink; x.fillText(t, X, Y)
  if (dot) { x.beginPath(); x.lineWidth = 4; if (k !== 'p') x.arc(k === 't' ? 11 : c.width - 11, Y - 1, 5, 0, 7); else for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5 : 11; x.lineTo(16 + r * Math.cos(a), Y - 1 + r * Math.sin(a)) } x.closePath(); x.stroke(); x.fill() }
  return { width: c.width, height: c.height, data: new Uint8Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }
}
export const size = g => { let t = 0; for (const p of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) { const r = p[0]; let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; t += Math.abs(a) } return t }
// A good spot for a label: the point inside the shape that is farthest from its edges
export function spot(g) {
  let best = null, size = 0; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  for (const p of polys) { let a = 0; const r = p[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; if (Math.abs(a) > size) { size = Math.abs(a); best = r } }
  if (!best) return null
  const step = Math.max(1, Math.floor(best.length / 220)), r = best.filter((_, i) => i % step === 0), xs = r.map(p => p[0]), ys = r.map(p => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], k = Math.cos((y0 + y1) / 2 * Math.PI / 180)
  let top = [-1, (x0 + x1) / 2, (y0 + y1) / 2]
  const test = (x, y) => { let inside = false, d = 1e9; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[j], [bx, by] = r[i]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; const ux = (bx - ax) * k, uy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * k * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, ((x - ax) * k - ux * t) ** 2 + (y - ay - uy * t) ** 2) } if (inside && d > top[0]) top = [d, x, y] }
  const n = 12, w = (x1 - x0) / n, h = (y1 - y0) / n
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) test(x0 + w * (i + .5), y0 + h * (j + .5))
  const [, cx, cy] = top; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) test(cx + w * i / 5, cy + h * j / 5)
  return [top[1], top[2]]
}
const given = new Map()
export const set = (k, d) => { if (['names', 'towns', 'cnames', 'pins'].includes(k)) given.set(k, d ?? EMPTY); map.getSource(k)?.setData(d ?? EMPTY) }
// District numbers. In a small state they're nudged apart so none hides another. In a crowded one, the largest districts keep theirs until he zooms in.
let labels = []
export const names = list => { labels = list.filter(x => x.at); map.setLayoutProperty('names', 'icon-allow-overlap', labels.length < 20); spread() }
function spread() {
  const few = labels.length < 20, p = labels.map(l => { const q = map.project(l.at); return { x: q.x, y: q.y, w: 7 + 4.6 * String(l.t).length, still: q } })
  if (few) for (let r = 0; r < 24; r++) { let hit = false; for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) { const a = p[i], b = p[j], dx = a.x - b.x, dy = a.y - b.y, ox = a.w + b.w - Math.abs(dx), oy = 19 - Math.abs(dy); if (ox > 0 && oy > 0) { hit = true; if (ox < oy * 1.6) { const s = (dx < 0 ? -1 : 1) * ox / 2; a.x += s; b.x -= s } else { const s = (dy < 0 ? -1 : 1) * oy / 2; a.y += s; b.y -= s } } } if (!hit) break }
  set('names', { type: 'FeatureCollection', features: labels.map((l, i) => { const q = p[i], far = Math.hypot(q.x - q.still.x, q.y - q.still.y); return { type: 'Feature', properties: { i: 'n:' + l.t, k: -(l.size ?? 0) }, geometry: { type: 'Point', coordinates: far > 1 && far < 40 ? map.unproject([q.x, q.y]).toArray() : l.at } } }) })
}
let counties
export async function countyLines(st) { counties ??= await load('data/counties.json'); const f = Object.keys(FIPS).find(k => FIPS[k] === st), t = counties; return { type: 'Feature', properties: {}, geometry: mesh(t, { type: 'GeometryCollection', geometries: t.objects.counties.geometries.filter(g => String(g.id).padStart(5, '0').startsWith(f)) }, (a, b) => a !== b) } }
export function land(shape) {   // everything outside this outline goes dark
  const polys = shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates, holes = polys.map(p => p[0]).filter(r => r.length > 3)
  set('land', { type: 'Feature', properties: {}, geometry: shape }); set('mask', { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-200, -5], [10, -5], [10, 80], [-200, 80], [-200, -5]].map(([x, y]) => [Math.max(-179.99, x), y]), ...holes] } })
}
export function fit(shape, st, ms = 0) {   // frame the real outline as it will sit on screen, not just its box
  const polys = shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates, pts = []
  for (const p of polys) for (let i = 0; i < p[0].length; i += p[0].length > 400 ? 5 : 1) { const [x, y] = p[0][i]; if (!(st === 'AK' && x > 0) && !(st === 'HI' && x < -161)) { const m = gl.MercatorCoordinate.fromLngLat([x, y]); pts.push([m.x, m.y]) } }
  const xs = pts.map(p => p[0]); const mid = (xs.reduce((a, b) => Math.min(a, b), 9) + xs.reduce((a, b) => Math.max(a, b), -9)) / 2
  now = st; home = { pts, zoom: 0, few: pts.filter((_, i) => i % Math.ceil(pts.length / 260) === 0).map(([x, y]) => new gl.MercatorCoordinate(x, y).toLngLat()), tilt: st === 'AK' || st === 'HI' ? 0 : (mid * 360 - 180 + 96) * .6 }; look(); goHome(ms); around(st)
}
function frame(bearing) {
  const t = bearing * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); let a = 9, b = 9, x = -9, y = -9
  for (const [u, v] of home.pts) { const p = c * u + s * v, q = c * v - s * u; if (p < a) a = p; if (p > x) x = p; if (q < b) b = q; if (q > y) y = q }
  const el = $('map'), w = el.clientWidth - 44, h = el.clientHeight - 44, n = $('note'), room = !n.hidden && n.offsetHeight > el.clientHeight * .5 ? Math.min(el.clientWidth * .46, n.offsetLeft + n.offsetWidth - 20) : 0, side = innerWidth > 700 ? 60 : 0, k = Math.min((w - side - room) / (x - a), h / (y - b)), p = (a + x - room / k) / 2, q = (b + y) / 2   // leave room for an open panel
  return { center: new gl.MercatorCoordinate(c * p - s * q, s * p + c * q).toLngLat(), zoom: Math.log2(k / 512) }
}
function aim(bearing, pitch) {   // tilted land takes less room, so measure it where it would stand and step closer
  const c = frame(bearing), el = $('map'), n = $('note'), left = !n.hidden && n.offsetHeight > el.clientHeight * .5 ? Math.min(el.clientWidth * .46, n.offsetLeft + n.offsetWidth - 20) : 0, w = el.clientWidth - 110 - left, h = el.clientHeight - 90, was = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }; let { center, zoom } = c; measuring = true
  for (let i = 0; i < 6; i++) { map.jumpTo({ center, zoom, bearing, pitch }); let a = 1e9, b = 1e9, x = -1e9, y = -1e9; for (const q of home.few) { const p = map.project(q); if (p.x < a) a = p.x; if (p.x > x) x = p.x; if (p.y < b) b = p.y; if (p.y > y) y = p.y } center = map.unproject([(a + x) / 2 + 28 - left / 2, (b + y) / 2]); zoom += Math.log2(Math.min(w / (x - a), h / (y - b))) * .85 }
  map.jumpTo(was); measuring = false; return { center, zoom }
}
export function goHome(ms = 500) { if (!home || !$('map').clientWidth) return; map.resize(); const bearing = up ? 0 : home.tilt, c = three ? aim(bearing, 58) : frame(bearing); if (Math.abs(home.zoom - c.zoom) > .01 || !home.zoom) { home.zoom = c.zoom; look() } map.easeTo({ ...c, bearing, pitch: three ? 58 : 0, duration: ms }); if (three) setTimeout(sliders, ms + 50) }
export const north = () => { up = !up; $('mNorth').setAttribute('aria-pressed', up); goHome(400) }
export const is3d = () => three
export function solid(v) { three = v; $('m3d').setAttribute('aria-pressed', v); $('tilt').hidden = !v; map.setTerrain(v ? { source: 'dem', exaggeration: S.set.height } : null); map.setPixelRatio(ratio()); goHome(900) }
function sliders() { $('tiltV').value = map.getPitch(); $('turnV').value = map.getBearing() }
$('tiltV').oninput = e => map.jumpTo({ pitch: +e.target.value }); $('turnV').oninput = e => map.jumpTo({ bearing: +e.target.value })
let tiles = ''
export function look() {
  if (!map) return; const s = S.set, T = s.topo, [lo, hi] = LAND[now], see = (l, v) => map.setLayoutProperty(l, 'visibility', v ? 'visible' : 'none')
  see('hills', s.relief || T); see('tint', T); for (const l of ['water', 'streams']) see(l, s.water || T); map.setPaintProperty('water', 'fill-color', T ? '#2f6f9f' : LOOK().water); map.setPaintProperty('streams', 'line-color', T ? '#2f6f9f' : LOOK().stream); const z = home?.zoom ?? 6; map.setPaintProperty('streams', 'line-opacity', T ? .9 : ['interpolate', ['linear'], ['zoom'], z + .35, 0, z + 1.1, .75]); see('towns', s.towns); see('cnames', s.towns)
  if (T) map.setPaintProperty('tint', 'color-relief-color', ['interpolate', ['linear'], ['elevation'], ...RAMP.flatMap(([t, c]) => [(lo + (hi - lo) * t) / 3.28084, c])])
  const c = T || s.contours, r = s.ridges, t = `topo://{z}-{x}-{y}/${c ? 1 : 0}${r ? 1 : 0}${hi - lo < 1000 ? 10 : hi - lo < 2500 ? 5 : 1}`; see('topo', c || r); if ((c || r) && t !== tiles) { tiles = t; map.getSource('topo').setTiles([t]) }
  for (const l of ['area', 'units']) map.setPaintProperty(l, 'fill-opacity', pale ? .12 : T ? controls.drawing ? .3 : 0 : s.strength / 100); map.setPaintProperty('lines', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, T ? 2.6 : 1.8, 10, T ? 4.4 : 3.6])
  dress(); map.setPaintProperty('land', 'fill-color', pale ? LOOK().pale : LOOK().land); map.setPaintProperty('mask', 'fill-opacity', s.neighbors ? .72 : 1); if (three) map.setTerrain({ source: 'dem', exaggeration: s.height }); map.setPixelRatio(ratio()); controls.twoFingers = s.move === 'two'; controls.swipe = s.swipe === 'zoom' || s.move !== 'two' ? 'zoom' : 'move'; $('mTopo').setAttribute('aria-pressed', !!T)
}
// His look: background, borders, shading and labels
let worn = ''
function dress() {
  const l = LOOK(); if (worn === l.id) return; const set = (k, p, v) => map.setPaintProperty(k, p, v); $('state').style.background = l.back; set('bg', 'background-color', l.back); set('mask', 'fill-color', l.back); set('lines', 'line-color', l.line)
  set('fine', 'line-color', l.fine); set('fine', 'line-opacity', ['interpolate', ['linear'], ['zoom'], 7.5, .12 * l.fineO, 10, .45 * l.fineO]); set('county', 'line-color', l.county); set('county', 'line-opacity', l.countyO); set('hills', 'hillshade-shadow-color', l.shadow); set('hills', 'hillshade-highlight-color', l.high); set('hills', 'hillshade-accent-color', l.accent)
  map.setLayoutProperty('glow', 'visibility', l.glow ? 'visible' : 'none'); if (l.glow) { set('glow', 'line-color', l.glow[0]); set('glow', 'line-width', l.glow[1]); set('glow', 'line-blur', l.glow[2]); set('glow', 'line-opacity', l.glow[3]) }
  for (const i of map.listImages()) if (i[1] === ':') map.removeImage(i)   // labels are drawn again in the new ink
  worn = l.id; for (const k of ['names', 'towns', 'cnames', 'pins']) { const s = map.getSource(k), d = given.get(k); if (s && d) s.setData(d) }
}
addEventListener('look', () => { if (map) look() })
// Rivers, towns and county names arrive after the map does
let near
async function around(st) {
  if (near === st) return; near = st; for (const k of ['water', 'towns', 'cnames']) set(k)
  const point = (i, x, y, more) => ({ type: 'Feature', properties: { i, ...more }, geometry: { type: 'Point', coordinates: [x, y] } })
  const un = (r, q) => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) o.push([(x += r[i]) / q, (y += r[i + 1]) / q]); return o }
  load(`data/water/${st}.json`).then(w => { if (near === st) set('water', { type: 'FeatureCollection', features: [...w.p.map(p => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: p.map(r => un(r, w.q)) } })), ...w.l.map(([n, r]) => ({ type: 'Feature', properties: { n }, geometry: { type: 'LineString', coordinates: un(r, w.q) } }))] }) }).catch(() => 0)
  load('data/towns.json').then(t => { if (near !== st) return; const z = Math.floor(home.zoom), xs = home.few.map(p => p.lng).filter(x => x < 0).sort((a, b) => a - b), edge = (xs.at(-1) - (xs.at(-1) - xs[0]) * .1) * 1e3; map.setFilter('towns', ['<=', ['get', 'l'], ['step', ['zoom'], 0, z + 1, 1, z + 2, 2, z + 3, 3, z + 4, 4]]); set('towns', { type: 'FeatureCollection', features: t[st].map(([n, x, y, l], k) => x > edge ? point('u:' + n, x / 1e3, y / 1e3, { l, k, e: 1 }) : point('t:' + n, x / 1e3, y / 1e3, { l, k })) }) }).catch(() => 0)
  counties ??= await load('data/counties.json'); if (near !== st) return; const f = Object.keys(FIPS).find(k => FIPS[k] === st); set('cnames', { type: 'FeatureCollection', features: counties.objects.counties.geometries.filter(g => String(g.id).padStart(5, '0').startsWith(f)).map(g => { const at = spot(feature(counties, g).geometry); return at && point('c:' + g.properties.name, ...at) }).filter(Boolean) })
}
// How high is the land under the pointer?
let last = 0
async function here(p) {
  const me = ++last, z = Math.max(5, Math.min(now === 'VA' ? 10 : 11, Math.floor(map.getZoom()))), { lng, lat } = map.unproject([p.x, p.y]), n = 2 ** z, x = (lng + 180) / 360 * n, y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n
  await new Promise(r => setTimeout(r, 60)); if (me !== last) return; const h = await ask({ url: where(`${z}-${Math.floor(x)}-${Math.floor(y)}`), at: [Math.floor(x % 1 * 512), Math.floor(y % 1 * 512)] }).catch(() => null); if (me === last && h >= 5700 && now === 'VA') dispatchEvent(new Event('peak')); if (me === last) $('alt').textContent = h === null ? '' : `${Math.max(0, Math.round(h)).toLocaleString('en-US')} ft here \u00B7 `
}
export const topo = () => { S.set.topo = S.set.topo ? 0 : 1; keep(); look() }
let pale = false; export const faint = v => { if (pale !== v) { pale = v; if (map) look() } }
export const picture = () => new Promise(r => { map.once('render', () => map.getCanvas().toBlob(r, 'image/png')); map.triggerRepaint() })
export async function sharp() {   // the same picture with more detail, for one that will be enlarged
  const was = map.getPixelRatio(), k = Math.min(3, Math.max(was, 2.4)); if (k - was < .3) return picture()
  try { map.setPixelRatio(k); await new Promise(r => { const t = setTimeout(r, 6000); map.once('idle', () => { clearTimeout(t); r() }) }); return await picture() } finally { map.setPixelRatio(was) }
}
export const height = ([x, y]) => map.queryTerrainElevation?.([x, y])

// ---- the flight over Virginia ----
const STOPS = [['The Eastern Shore', 37.27, -75.98, 9.4, 250], ['Hampton Roads', 36.95, -76.33, 9.6, 300], ['Richmond, on the Fall Line', 37.54, -77.44, 9.7, 285], ['Charlottesville, facing the Blue Ridge', 38.03, -78.48, 10.3, 290], ['Rockfish Gap, over the Blue Ridge', 38.03, -78.86, 11, 330], ['The Shenandoah Valley', 38.45, -78.87, 9.9, 215], ['Roanoke', 37.27, -79.94, 10.4, 235], ['Mount Rogers, Virginia\u2019s highest point, 5,729 feet', 36.66, -81.54, 11, 250], ['Cumberland Gap', 36.6, -83.68, 11, 290]]
let flight = 0
export function stopFlight() { if (flight) { flight = 0; map.stop(); $('says').style.opacity = 0 } }
export async function fly(say) {
  dispatchEvent(new Event('flown'))
  const me = flight = Date.now(), was = three; if (!three) { three = true; $('m3d').setAttribute('aria-pressed', true); $('tilt').hidden = false; map.setTerrain({ source: 'dem', exaggeration: S.set.height }) }
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  for (const [name, y, x, z, bearing] of STOPS) { if (flight !== me) return; say(name, true); const o = { center: [x, y], zoom: z, bearing, pitch: 66 }; calm ? map.jumpTo(o) : map.easeTo({ ...o, duration: 7000, easing: t => t * t * (3 - 2 * t) }); await new Promise(r => setTimeout(r, calm ? 3500 : 7600)) }
  if (flight === me) { flight = 0; was ? goHome(3000) : solid(false); say('') ; $('says').style.opacity = 0 }
}
new MutationObserver(() => { if (home && !flight && map && Math.abs(map.getZoom() - home.zoom) < .05) goHome(400) }).observe($('note'), { attributeFilter: ['hidden'] })   // slide over when a panel opens or closes
$('mTopo').onclick = topo
addEventListener('keydown', stopFlight); $('map').addEventListener('pointerdown', stopFlight)
export { feature, mesh, merge }
