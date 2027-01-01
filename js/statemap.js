// One state on real terrain. Knows the camera, the land and the lines, but nothing about votes or drawing.
import * as gl from '../lib/maplibre-gl.js'
import { feature, mesh, merge } from '../lib/geo.js'
import { S, FIPS, load, keep } from './model.js'
import { MapControls } from './controls.js'
import { $, say } from './ui.js'
import { LOOK, big, hair, lettering } from './looks.js'
import { ask as shapes } from './ask.js'
gl.setWorkerUrl(new URL('../lib/maplibre-gl-worker.js', import.meta.url).href); gl.importScriptInWorkers(new URL('geo.js', import.meta.url).href)   // geo:// shapes, see geo.js
export let map, controls, on = {}
let home, three = false, up = false, shipped, flatTile, slow = 0, now = 'VA', measuring = false
// The street map's lettering, kept with the app so names need no outside font server
const FONTS = Object.fromEntries([['Roboto', 'roboto'], ['Roboto Medium', 'roboto-medium'], ['Roboto Italic', 'roboto-italic']].map(([n, f]) => [n, [[f, ['U+0000-00FF', 'U+0131', 'U+0152-0153', 'U+02BB-02BC', 'U+02C6', 'U+02DA', 'U+02DC', 'U+2000-206F', 'U+20AC', 'U+2122', 'U+2191', 'U+2193', 'U+2212', 'U+2215', 'U+FEFF', 'U+FFFD']], [f + '-ext', ['U+0100-02BA', 'U+02BD-02C5', 'U+02C7-02CC', 'U+02CE-02D7', 'U+02DD-02FF', 'U+1E00-1E9F', 'U+1EF2-1EFF', 'U+2020', 'U+20A0-20AB', 'U+20AD-20C0', 'U+2113']]].map(([k, r]) => ({ url: new URL(`../fonts/${k}.woff2`, import.meta.url).href, 'unicode-range': r }))]).concat([['Cabin', 'cabin'], ['Cabin Bold', 'cabin-bold']].map(([n, f]) => [n, [{ url: new URL(`../fonts/${f}.woff2`, import.meta.url).href, 'unicode-range': ['U+0000-FFFF'] }]])))
const NEAR = 9, SOON = 8   // from 9 in, exploring shows exact lines. They start loading at 8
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
// Precincts, blocks and district lines come from the map worker as tiles. wp://kind/state/turn/z/x/y
const FEED = { u: 'units', b: 'blocks', d: 'dist', a: 'seats', n: 'counts', h: 'house', k: 'house', j: 'house', r: 'streets' }
gl.addProtocol('wp', async q => { const [kind, st, , z, x, y] = q.url.slice(5).split('/'); return { data: await shapes({ do: 'tile', kind, st, z: +z, x: +x, y: +y }, [], () => { miss(FEED[kind], { z: +z, x: +x, y: +y }); sorry(FEED[kind]) }) } })
const cut = (kind, st, turn, more) => ({ type: 'vector', tiles: [`wp://${kind}/${st}/${turn}/{z}/{x}/{y}`], minzoom: 0, maxzoom: 14, ...more })
// Contour lines and ridgelines are drawn from the same height tiles by a background worker, so they cover every state
let artist, asked = 0; const waiting = new Map()
function ask(q, move) {
  if (!artist) { artist = new Worker(new URL('./topo.js', import.meta.url)); artist.onmessage = ({ data: d }) => { const w = waiting.get(d.id); waiting.delete(d.id); d.bad ? w?.[1](Error(d.bad)) : w?.[0](d.out) } }
  return new Promise((ok, no) => { waiting.set(++asked, [ok, no]); artist.postMessage({ ...q, id: asked }, move) })
}
gl.addProtocol('topo', async q => { const [k, f] = q.url.slice(7).split('/'), [z, , y] = k.split('-').map(Number); return { data: await ask({ url: where(k), z, y, contours: f[0] === '1', ridges: f[1] === '1', gap: ({ 2: 4000, 3: 2000, 4: 2000, 5: 1000, 6: 1000, 7: 500, 8: 500, 9: 200, 10: 100, 11: 100, 12: 50, 13: 40, 14: 20 }[z] ?? 50) / +f.slice(2) }) } })
// Lowest and highest land in each state, in feet
const LAND = Object.fromEntries('AK0-20235 AL0-2408 AR59-2725 AZ79-12630 CA0-14491 CO3366-14432 CT0-2451 DC0-409 DE0-449 FL0-433 GA0-4782 HI0-13791 IA486-1663 ID725-12656 IL256-1227 IN335-1250 KS702-4040 KY257-4139 LA0-489 MA0-3491 MD0-3368 ME0-5264 MI571-2013 MN597-2297 MO112-1772 MS0-748 MT1870-12733 NC0-6681 ND778-3461 NE846-5428 NH0-6283 NJ0-1803 NM2877-13156 NV482-13130 NY0-5336 OH223-1547 OK302-4975 OR0-11234 PA0-3210 PR0-4390 RI0-810 SC0-3550 SD965-7175 TN177-6644 TX0-8630 UT2428-13447 VA0-5729 VT92-4391 WA0-14408 WI407-1947 WV167-4864 WY3153-13798'.split(' ').map(s => [s.slice(0, 2), s.slice(2).split('-').map(Number)]))
const RAMP = [[0, '#2c5a44'], [.03, '#3f7350'], [.09, '#6f955b'], [.18, '#a9a866'], [.32, '#bd9a5e'], [.5, '#a06f47'], [.72, '#86695c'], [.88, '#a79d97'], [1, '#efebe5']]
// Buildings stand a little taller from afar, where true height would be a pixel or two
const RISE = k => ['interpolate', ['linear'], ['zoom'], 13, ['*', 1.9, ['get', k]], 15.2, ['*', 1.15, ['get', k]], 16.5, ['get', k]]
const light = () => S.set.quality === 'light' || S.set.quality === 'auto' && slow > 0
const ratio = () => Math.min(devicePixelRatio || 1, light() ? 1 : S.set.quality === 'full' ? 3 : 2)
const crisp = () => { const r = ratio(); if (map.getPixelRatio() !== r) map.setPixelRatio(r) }   // setting it starts the whole picture over, so only when it's new
// Out of sight, the longer jobs stop for breath every few milliseconds, so the card, the keys and the pointer never have to wait for them
const hid = () => $('state').classList.contains('wings'); let began = 0
export const breath = async () => { if (!hid() || performance.now() - began < 5) return; await new Promise(r => setTimeout(r)); began = performance.now() }
export async function spots(l) { for (const g of l) { spot(g); await breath() } }   // where each number goes, worked out ahead
let going; export const setup = () => going ??= build().catch(e => { going = null; map = null; throw e })   // once, even when two parts ask at the same moment
const born = m => { map = m }   // until its style is in, a map refuses nearly everything, so nobody else sees it before then
async function build() {
  shipped = new Set(await load('data/terrain/index.json'))
  const src = data => ({ type: 'geojson', data: data ?? EMPTY, tolerance: .2, buffer: 64 })
  const map = new gl.Map({
    container: 'map', interactive: false, attributionControl: false, maxPitch: 78, fadeDuration: 0, pixelRatio: ratio(), canvasContextAttributes: { antialias: false, preserveDrawingBuffer: false }, center: [-79, 37.7], zoom: 6, renderWorldCopies: false,
    style: {
      version: 8, 'font-faces': FONTS, sources: {
        dem: { type: 'raster-dem', tiles: ['dem://{z}-{x}-{y}'], tileSize: 512, encoding: 'terrarium', maxzoom: 13, minzoom: 2 }, hills: { type: 'raster-dem', tiles: ['dem://{z}-{x}-{y}'], tileSize: 512, encoding: 'terrarium', maxzoom: 14, minzoom: 2 },
        topo: { type: 'raster', tiles: ['topo://{z}-{x}-{y}/001'], tileSize: 512, minzoom: 2, maxzoom: 14 }, water: src(), towns: src(), cnames: src(), pins: src(), dots: src(),
        land: src(), area: { ...src(), promoteId: 'd' }, units: cut('u', '-', 0), blocks: cut('b', '-', 0, { minzoom: 12 }), dist: cut('d', '-', 0), seats: cut('a', '-', 0), pieces: src(), land2: src(), mask2: src(), mask: src(), extra: src(), spot: src(), other: src(), names: src(), house: cut('h', '-', 0, { minzoom: 13 }), pop: src(), counts: cut('n', '-', 0, { minzoom: 12 }) },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#000' } },
        { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#6f7178', 'fill-antialias': false } }, { id: 'land2', type: 'fill', source: 'land2', minzoom: SOON, paint: { 'fill-color': '#6f7178', 'fill-antialias': false } },
        { id: 'tint', type: 'color-relief', source: 'hills', layout: { visibility: 'none' }, paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], 0, '#2c5a44', 1700, '#efebe5'], 'color-relief-opacity': 1 } },
        { id: 'area', type: 'fill', source: 'area', paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], '#6C6E74'], 'fill-opacity': .78, 'fill-antialias': false } },
        { id: 'seats', type: 'fill', source: 'seats', 'source-layer': 'a', minzoom: SOON, layout: { visibility: 'none' }, paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], '#6C6E74'], 'fill-opacity': .78, 'fill-antialias': false } },
        { id: 'units', type: 'fill', source: 'units', 'source-layer': 'p', layout: { visibility: 'none' }, paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], '#6C6E74'], 'fill-opacity': .78, 'fill-antialias': false } },
        { id: 'pieces', type: 'fill', source: 'pieces', maxzoom: 12, layout: { visibility: 'none' }, paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], ['get', 'c']], 'fill-opacity': .78, 'fill-antialias': false } },
        { id: 'blocks', type: 'fill', source: 'blocks', 'source-layer': 'b', minzoom: 12, layout: { visibility: 'none' }, paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], 'rgba(0,0,0,0)'], 'fill-opacity': .78, 'fill-antialias': false } },
        { id: 'hills', type: 'hillshade', source: 'hills', paint: { 'hillshade-exaggeration': .85, 'hillshade-shadow-color': 'rgba(0,0,0,.75)', 'hillshade-highlight-color': 'rgba(255,255,255,.5)', 'hillshade-accent-color': 'rgba(0,0,0,.35)' } },
        { id: 'flip', type: 'fill', source: 'area', filter: ['==', ['get', 'd'], -1], paint: { 'fill-pattern': 'flip' } }, { id: 'flip2', type: 'fill', source: 'seats', 'source-layer': 'a', minzoom: SOON, layout: { visibility: 'none' }, filter: ['==', ['id'], -1], paint: { 'fill-pattern': 'flip' } },
        { id: 'topo', type: 'raster', source: 'topo', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0 } },
        { id: 'water', type: 'fill', source: 'water', maxzoom: 12, filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['>=', ['get', 'w'], ['step', ['zoom'], .006, 8.2, .002, 9.4, 0]]],   // w: how wide it is, in degrees. From afar a long thin river would be drawn as a wedge, and its line shows it better
          paint: { 'fill-color': '#0c1c2b', 'fill-opacity': .9 } },
        { id: 'wet', type: 'fill', source: 'blocks', 'source-layer': 'w', minzoom: 12, paint: { 'fill-color': '#0c1c2b', 'fill-opacity': .9, 'fill-antialias': false } },
        { id: 'streams', type: 'line', source: 'water', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#4d93bd', 'line-opacity': 0, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, .7, 9, 1.6, 12, 3] } },
        { id: 'dots', type: 'circle', source: 'dots', paint: { 'circle-color': ['match', ['get', 'g'], 1, '#d8d2c2', 2, '#e8a33c', 3, '#35b8a4', 4, '#c58be0', '#e5df55'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 1.05, 9, 2, 12, 3.6] } },
        { id: 'mesh', type: 'line', source: 'blocks', 'source-layer': 'm', minzoom: 12, layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': '#000', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12, .16, 14, .42], 'line-width': ['interpolate', ['linear'], ['zoom'], 12, .5, 16, 1] } },
        { id: 'fine', type: 'line', source: 'units', 'source-layer': 'l', minzoom: 7.5, layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#000', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 7.5, .12, 10, .45], 'line-width': ['interpolate', ['linear'], ['zoom'], 10, .7, 14, 1.6] } },
        { id: 'county', type: 'line', source: 'units', 'source-layer': 'c', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#000', 'line-opacity': .4, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1, 14, 2.4] } },
        { id: 'city', type: 'line', source: 'units', 'source-layer': 't', layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': '#ffe9c4', 'line-opacity': .75, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.1, 14, 2] } },
        { id: 'extra', type: 'line', source: 'extra', paint: { 'line-color': '#fff', 'line-width': 1.6 } },
        { id: 'spot2', type: 'line', source: 'spot', layout: { 'line-join': 'round' }, paint: { 'line-color': '#000', 'line-opacity': .55, 'line-width': 4.5 } }, { id: 'spot', type: 'line', source: 'spot', layout: { 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 2 } },
        { id: 'glow', type: 'line', source: 'area', layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 8, 'line-blur': 6, 'line-opacity': .7 } },
        { id: 'lines', type: 'line', source: 'area', layout: { 'line-join': 'round' }, paint: { 'line-color': '#101116', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.8, 10, 3.6] } },
        { id: 'dglow', type: 'line', source: 'dist', 'source-layer': 'd', layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 8, 'line-blur': 6, 'line-opacity': .7 } },
        { id: 'dist', type: 'line', source: 'dist', 'source-layer': 'd', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#101116', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.8, 10, 3.6] } },
        { id: 'other', type: 'line', source: 'other', layout: { 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 2.2, 'line-dasharray': [2.5, 1.6] } },
        { id: 'pick', type: 'line', source: 'area', layout: { 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-opacity': 0, 'line-opacity-transition': { duration: 0 }, 'line-width': ['case', ['==', ['feature-state', 'p'], 1], 2.6, 0] } },   // laid out just like lines, so the two share their shapes. No fade: 3D paints the ground once, at the start of it
       
        ...[['tall', 'p'], ['tallb', 'b']].map(([id, l]) => ({ id, type: 'fill-extrusion', source: 'house', 'source-layer': l, minzoom: 13, layout: { visibility: 'none', 'fill-extrusion-roof-shape': ['match', ['get', 'r'], 1, 'hipped', 'flat'] }, paint: { 'fill-extrusion-color': '#ddd', 'fill-extrusion-height': RISE('h'), 'fill-extrusion-base': RISE('b'), 'fill-extrusion-ambient-occlusion-wall-intensity': .35, 'fill-extrusion-ambient-occlusion-wall-radius': 5 } })),
        { id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#000', 'fill-antialias': false } }, { id: 'mask2', type: 'fill', source: 'mask2', minzoom: SOON, paint: { 'fill-color': '#000', 'fill-antialias': false } },
        { id: 'cnames', type: 'symbol', source: 'cnames', minzoom: 7.4, layout: { 'icon-image': ['get', 'i'], 'icon-padding': 3 } },
        { id: 'towns', type: 'symbol', source: 'towns', layout: { 'icon-image': ['get', 'i'], 'icon-anchor': ['case', ['has', 'e'], 'right', 'left'], 'icon-offset': ['case', ['has', 'e'], ['literal', [6, 0]], ['literal', [-6, 0]]], 'icon-padding': 2, 'symbol-sort-key': ['get', 'k'] } },
        ...[['B', 11, 12], ['P', 12, 6], ['T', 12.5, 5], ['C', 13.5, 5]].map(([k, size, minzoom]) => ({ id: 'pop' + k, type: 'symbol', source: k === 'B' ? 'counts' : 'pop', ...(k === 'B' ? { 'source-layer': 'n' } : {}), minzoom, filter: k === 'B' ? ['all', ['<=', ['get', 'z'], ['*', 10, ['+', ['zoom'], .6]]], ['any', ['>', ['get', 'n'], 0], ['>=', ['zoom'], 16]]] : ['all', ['==', ['get', 'k'], k], ['<=', ['get', 'z'], ['+', ['zoom'], .6]]], layout: { visibility: 'none', 'text-field': '', 'text-font': ['Cabin Bold'], 'text-size': size, 'text-max-width': 9, 'text-line-height': 1.12, 'text-padding': k === 'B' ? 1 : 3, 'symbol-sort-key': ['get', 's'] }, paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(0,0,0,.72)', 'text-halo-width': 1.6, ...(k === 'B' ? { 'text-opacity': ['case', ['==', ['get', 'n'], 0], .55, 1] } : {}) } })),
        { id: 'pins', type: 'symbol', source: 'pins', layout: { 'icon-image': ['get', 'i'], 'icon-anchor': 'left', 'icon-offset': [-10, 0], 'icon-allow-overlap': true } },
        { id: 'names', type: 'symbol', source: 'names', layout: { 'icon-image': ['get', 'i'], 'icon-padding': 1, 'symbol-sort-key': ['get', 'k'], 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport' } },
      ],
    },
  })
  // Being told what it already knows would still make the map draw everything again, so it only hears what's new
  const alike = (a, b) => a === b || a !== null && b !== null && typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b), only = (name, is) => { const f = map[name]; map[name] = (...a) => map.getLayer(a[0]) && is(...a) ? map : f.apply(map, a) }
  only('setPaintProperty', (l, p, v) => alike(map.getPaintProperty(l, p) ?? null, v ?? null)); only('setLayoutProperty', (l, p, v) => alike(map.getLayoutProperty(l, p) ?? (p === 'visibility' ? 'visible' : null), v ?? null)); only('setFilter', (l, f) => alike(map.getFilter(l) ?? null, f ?? null)); only('setLayerZoomRange', (l, a, b) => { const q = map.getLayer(l); return (q.minzoom ?? 0) === a && (q.maxzoom ?? 24) === b })
  // Once in a long while two changes to a tile cross on the way, and it names a feature it no longer has. Then nothing is there for now, and the tile is asked for again
  const query = map.queryRenderedFeatures; map.queryRenderedFeatures = (at, o) => { try { return query.call(map, at, o) } catch { for (const l of o?.layers ?? []) fresh1(map.getLayer(l)?.source); map._update(); return [] } }
  map.getCanvas().addEventListener('webglcontextrestored', () => dispatchEvent(new Event('revive')))   // see app.js: the map comes back, but its colors don't
  map.on('error', e => { if (location.search.includes('test')) console.log('MAP', e.error?.message); const t = e.tile?.tileID?.canonical; if (e.sourceId === 'streets' && stumble(t)) return; miss(e.sourceId, t); sorry(e.sourceId) })                 // a missing tile keeps the coarser one on screen
  const type = Promise.all(['700 34px Cabin', '400 25px Cabin'].map(f => document.fonts.load(f))).catch(() => 0)
  map.setMissingStyleImageResolver(async n => { await type; await breath(); if (map.hasImage(n)) return; if (n === 'hatch') { const s = 18, d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const a = (x + s - y) % s; if (a < 3) d.set([255, 207, 122, a === 1 ? 210 : 105], (y * s + x) * 4) } map.addImage(n, { width: s, height: s, data: d }, { pixelRatio: 2 }) } else if (n === 'flip') { const s = 16, d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if ((x + y) % s < s / 2) d[(y * s + x) * 4 + 3] = 75; map.addImage(n, { width: s, height: s, data: d }, { pixelRatio: 2 }) } else if (/^(shield|poi)-/.test(n)) { const p = await street.icon(n, dark()); if (!map.hasImage(n)) map.addImage(n, p, { pixelRatio: 3 }) } else if (n[1] === ':') map.addImage(n, tag(n.slice(2), n[0]), { pixelRatio: 2 }) })
  const brush = map.getCanvas().getContext('webgl2')
  // While a state gets ready out of sight, each piece that arrives would have the whole map drawn again, a dozen times or more, and nobody sees it. So it waits until every piece is there. The pieces themselves keep coming just as fast
  const look = map.style, fade = look.getTransition; look.getTransition = () => hid() ? { duration: 0, delay: 0 } : fade.call(look)   // nor does anything fade in there: a state would only be ready a third of a second later, and drawn all the while
  const art = map.painter, draw = art.render; art.render = (...a) => { const far = hid(); if (far && (!map.loaded() || map._placementDirty)) return; draw.apply(art, a); if (far) brush?.flush() }   // flush: out of sight, nothing else pushes the drawing on to the graphics chip, and it would all pile up for the moment he opens a state
  await new Promise(r => map.once('style.load', r)); born(map)
  map.on('sourcedata', e => { if (e.tile && e.sourceId === 'streets') { slips = 0; came = true } if (due.size && due.has(e.sourceId)) settle(e.sourceId); if (exact && !close && (e.sourceId === 'seats' || e.sourceId === 'dist')) take() }); map.on('idle', () => { for (const k of [...due.keys()]) settle(k); take() })
  let z0 = 0; map.on('zoom', () => { const z = map.getZoom(); if (close && z0 < NEAR && z >= NEAR && !landed()) { close = false; veil() } z0 = z })
  const el = $('map')
  controls = new MapControls(el, {
    tap: (p, sel) => { on.tap?.(p, sel); here(p) }, paintStart: p => on.paintStart?.(p), paintMove: p => on.paintMove?.(p), paintEnd: () => on.paintEnd?.(), paintCancel: () => on.paintCancel?.(), paintCount: () => on.paintCount?.() ?? 0,
    move: (dx, dy) => { stopFlight(); map.panBy([-dx, -dy], { duration: 0 }) }, zoom: (by, p) => { stopFlight(); zoom(by, p) },
    hold: p => on.hold?.(p), hover: p => { on.hover?.(p); here(p) }, leave: () => { on.leave?.(); $('alt').textContent = '' }, kind: k => on.kind?.(k), settle: () => {},
  }, { drawing: false, twoFingers: S.set.move === 'two', swipe: S.set.swipe })
  new ResizeObserver(() => map.resize()).observe(el); let seenAt; map.on('moveend', () => { if (measuring) return; const k = `${map.getZoom().toFixed(2)} ${map.getBearing().toFixed()} ${map.getPitch().toFixed()}`; if (k !== seenAt) { seenAt = k; if (labels.length < 20) spread() } })
  map.on('moveend', () => { if (!measuring) { glance(); enough() } }); map.on('idle', () => { if (fresh) search() }); meter()
}
// 3D asks a lot of a small computer. If frames keep coming late, the picture gets softer, then only the bigger buildings stay. When they come on time again, the detail returns.
export const strain = () => slow
function meter() {
  let busy = 16, good = 0, tries = 2, waiting = false, last = 0; const step = by => { slow += by; busy = 16; good = 0; crisp(); thin(); if (by > 0 && slow === 2 && tall) say('Showing the bigger buildings, so the map stays smooth') }
  map.on('render', () => {   // from one frame to the very next, so a pause between strokes doesn't look like a slow computer
    if (!three || waiting || S.set.quality !== 'auto') return; const t = document.timeline.currentTime, steady = t - last < 60; last = t; waiting = true
    requestAnimationFrame(now => {
      waiting = false; const d = now - t; if (away() || d > 900 || d > 34 && !map.areTilesLoaded()) return   // out of sight, or busy opening new land, which passes
      busy = busy * .94 + d * .06; if (busy > [55, 65, 90][slow]) step(1); else if (busy > 30) good = 0; else if (steady && busy < 24 && slow && tries && ++good > 240) { tries--; step(-1) }
    })
  })
}
// A piece of the map that didn't arrive is asked for again, a little later each time, and right away when the internet comes back
const missed = new Map(); let later = 0, waits = 0, since = 0
const NAMED = { streets: 'Streets', house: 'Buildings', counts: 'Block numbers' }
const away = () => document.hidden || !$('map').clientWidth || $('state').classList.contains('wings')   // nobody is looking at this map right now
function sorry(k) { if (!NAMED[k] || lost || away()) return; lost = true; say(NAMED[k] + (navigator.onLine ? ' didn\u2019t load. Trying again\u2026' : ' need the internet the first time you look somewhere')); setTimeout(() => { lost = false }, 6e4) }
function miss(k, t) {
  if (!k || !t) return; const l = missed.get(k) ?? missed.set(k, new Map()).get(k); l.set(`${t.z}/${t.x}/${t.y}`, { z: t.z, x: t.x, y: t.y })
  if (Date.now() - since > 12e4) waits = 0; since = Date.now(); if (!later && waits < 6) later = setTimeout(retry, 2500 * 2 ** waits++)
}
function retry() { clearTimeout(later); later = 0; if (!navigator.onLine) return; const l = [...missed]; missed.clear(); for (const [s, m] of l) if (map.getSource(s)) renew(s, [...m.values()]) }
// A photo or contour tile that never arrived has nothing to draw, so it has to start over. The library's own refreshTiles would treat it as a drawn tile that's out of date, and stop on it
function renew(s, l) {
  if (map.getSource(s).type !== 'raster') return map.refreshTiles(s, l); const m = map.style.tileManagers[s], v = m._inViewTiles
  for (const id of v.getAllIds()) { const t = v.getTileById(id), c = t.tileID.canonical; if (t.state === 'errored' && l.some(q => q.z === c.z && q.x === c.x && q.y === c.y)) m._reloadTile(id, 'loading') }
}
addEventListener('online', () => { if (map) { waits = 0; retry(); if (low) again() } })
export function zoom(by, p, ms = 0) { const z = Math.max(home ? home.zoom - .4 : 4, Math.min(18, map.getZoom() + Math.log2(by))); map.easeTo({ zoom: z, duration: ms, ...(p ? { around: map.unproject([p.x, p.y]) } : {}) }) }
export const middle = () => ({ x: $('map').clientWidth / 2, y: $('map').clientHeight / 2 })
// Labels are drawn once each: n district, t town, c county, p landmark
const LABEL = { n: [700, 34, 'label', 9, 0, 46], t: [400, 25, 'town', 6, 16, 36], u: [400, 25, 'town', 6, 16, 36], c: [400, 23, 'cname', 6, 0, 36], p: [700, 25, 'label', 7, 24, 36] }
function tag(t, k) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), [weight, px, who, halo, dot, tall] = LABEL[k], l = LOOK(), own = faced === l.id && l.face, [ink, edge] = l[who], f = `${own && own[0] !== 'Head' ? 400 : weight} ${Math.round(px * big() * (own ? l.size ?? 1 : 1))}px ${own ? `"${own[0]}", ` : ''}Cabin, sans-serif`; x.font = f; c.width = Math.ceil(x.measureText(t).width) + 16 + dot; c.height = Math.round(tall * big())
  const X = c.width / 2 + (k === 'u' ? -dot : dot) / 2, Y = c.height / 2 + 1; x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = halo; x.strokeStyle = edge; x.strokeText(t, X, Y); x.fillStyle = ink; x.fillText(t, X, Y)
  if (dot) { x.beginPath(); x.lineWidth = 4; if (k !== 'p') x.arc(k === 't' ? 11 : c.width - 11, Y - 1, 5, 0, 7); else for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5 : 11; x.lineTo(16 + r * Math.cos(a), Y - 1 + r * Math.sin(a)) } x.closePath(); x.stroke(); x.fill() }
  return { width: c.width, height: c.height, data: new Uint8Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }
}
export const size = g => { let t = 0; for (const p of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) { const r = p[0]; let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; t += Math.abs(a) } return t }
// A good spot for a label: the point inside the shape that is farthest from its edges
const spotted = new WeakMap(); export const spot = g => { if (!spotted.has(g)) spotted.set(g, inside(g)); return spotted.get(g) }
function inside(g) {
  let best = null, size = 0; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  for (const p of polys) { let a = 0; const r = p[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; if (Math.abs(a) > size) { size = Math.abs(a); best = r } }
  if (!best) return null
  const step = Math.max(1, Math.floor(best.length / 220)), r = best.filter((_, i) => i % step === 0), m = r.length; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of r) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  const k = Math.cos((y0 + y1) / 2 * Math.PI / 180), ax = new Float64Array(m), ay = new Float64Array(m), ux = new Float64Array(m), uy = new Float64Array(m), len = new Float64Array(m); for (let i = 0, j = m - 1; i < m; j = i++) { ax[i] = r[j][0]; ay[i] = r[j][1]; ux[i] = (r[i][0] - r[j][0]) * k; uy[i] = r[i][1] - r[j][1]; len[i] = ux[i] * ux[i] + uy[i] * uy[i] || 1 }
  // How far from the edge a point is, squared. It stops at the first edge that's closer than the best point so far, and begins with the one that settled the last point
  let top = [-1, (x0 + x1) / 2, (y0 + y1) / 2], last = 0; const test = (x, y) => {
    let d = 1e9; for (let n = 0, i = last; n < m; n++, i = i + 1 === m ? 0 : i + 1) { const p = (x - ax[i]) * k, q = y - ay[i]; let s = (p * ux[i] + q * uy[i]) / len[i]; s = s < 0 ? 0 : s > 1 ? 1 : s; const u = p - ux[i] * s, v = q - uy[i] * s, e = u * u + v * v; if (e < d) { d = e; if (d <= top[0]) { last = i; return d } } }
    let hit = false; for (let i = 0, j = m - 1; i < m; j = i++) { const [px, py] = r[j], [qx, qy] = r[i]; if (py > y !== qy > y && x < (qx - px) * (y - py) / (qy - py) + px) hit = !hit } if (!hit) return -d; if (d > top[0]) top = [d, x, y]; return d
  }
  // A grid of points. One that couldn't beat the best, or must be outside, going by how far its neighbors are from the edge, isn't tried
  const grid = (n, at, dx, dy) => {
    const near = new Float64Array(n * n), out = new Float64Array(n * n), side = Math.hypot(dx * k, dy), by = [[0, 1, Math.abs(dy)], [1, 0, Math.abs(dx * k)], [1, 1, side], [1, -1, side]]
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const c = i * n + j, most = Math.sqrt(top[0] > 0 ? top[0] : 0) * (1 - 1e-9); let skip = false; near[c] = Infinity
      for (const [a, b, far] of by) { const p = i - a, q = j - b; if (p < 0 || q < 0 || q >= n) continue; const o = p * n + q, clear = out[o] * (1 - 1e-9) - far; if (clear > out[c]) out[c] = clear; near[c] = Math.min(near[c], near[o] + far); if (clear > 0 || near[c] < most) skip = true }
      if (!skip) { const d = test(...at(i, j)), s = Math.sqrt(Math.abs(d)); near[c] = s; out[c] = d < 0 ? s : 0 }
    }
  }
  const n = 12, w = (x1 - x0) / n, h = (y1 - y0) / n; grid(n, (i, j) => [x0 + w * (i + .5), y0 + h * (j + .5)], w, h); const [, cx, cy] = top; grid(5, (i, j) => [cx + w * (i - 2) / 5, cy + h * (j - 2) / 5], w / 5, h / 5)
  return [top[1], top[2]]
}
const given = new Map()
export const set = (k, d) => { if (['names', 'towns', 'cnames', 'pins'].includes(k)) given.set(k, d ?? EMPTY); had.delete(map.getSource(k)); map.getSource(k)?.setData(d ?? EMPTY) }
// The same for shapes that come and go one at a time, each with an id nothing else has had. Only what's new since the last call is sent
const had = new WeakMap()
export function setChanged(k, l) {
  const s = map.getSource(k), old = had.get(s), now = new Set(l.map(f => f.id)); if (!s) return; had.set(s, now); if (!old) return s.setData({ type: 'FeatureCollection', features: l })
  const remove = [...old].filter(id => !now.has(id)), add = l.filter(f => !old.has(f.id)); if (remove.length || add.length) s.updateData({ remove, add })
}
// What color each precinct and each block is wearing right now. Asking for the one it has costs nothing
export const inks = [], dyed = new Map()
export const ink = (i, c) => inks[i] !== c && (inks[i] = c, map.setFeatureState({ source: 'units', sourceLayer: 'p', id: i }, { c }), true)
export const dye = (g, c) => dyed.get(g) !== c && (c ? dyed.set(g, c) : dyed.delete(g), map.setFeatureState({ source: 'blocks', sourceLayer: 'b', id: g }, { c: c ?? null }), true)
export const tintPiece = (id, c) => map.setFeatureState({ source: 'pieces', id }, { c })   // one piece of a split precinct, while the brush is still down
// ---- custom layers: his own files and other maps, see-through, above everything he paints ----
// l: the layers, top one first. Each has { id, geo, on, c, w, d, s, f, own }. Its shapes carry k: f a filled shape, l a line, p a landmark, t a label
let held = []
const DASH = [null, [3, 2], [.1, 2]], rim1 = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return v[0] * .3 + v[1] * .59 + v[2] * .11 > 95 ? '#0b0d14' : '#ffffff' }   // a thin edge that keeps a line clear of any color under it
export function tops(l) {
  const ids = l.map(t => 'top-' + t.id), is = k => ['==', ['get', 'k'], k], round = { 'line-join': 'round', 'line-cap': 'round' }; for (const k of held) if (!ids.includes(k)) { for (const p of 'fhlptn') map.removeLayer(k + p); map.removeSource(k) }
  for (const [i, t] of [...l.entries()].reverse()) {
    const k = ids[i], s = map.getSource(k), text = (size, more) => ({ visibility: 'none', 'text-field': ['get', 'n'], 'text-font': ['Cabin Bold'], 'text-size': size, 'text-max-width': 9, 'text-line-height': 1.1, ...more })
    if (!s) {
      map.addSource(k, { type: 'geojson', data: t.geo, tolerance: .2, buffer: 64 })
      map.addLayer({ id: k + 'f', type: 'fill', source: k, filter: is('f'), paint: { 'fill-antialias': false } }, 'dots'); for (const p of 'hl') map.addLayer({ id: k + p, type: 'line', source: k, filter: is('l'), layout: round }, 'tall')
      map.addLayer({ id: k + 'p', type: 'circle', source: k, filter: is('p'), paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 3.5, 12, 6.5], 'circle-stroke-width': 1.6 } }, 'pins')
      map.addLayer({ id: k + 't', type: 'symbol', source: k, filter: is('t'), layout: text(['interpolate', ['linear'], ['zoom'], 6, 13, 11, 17], { 'text-variable-anchor': ['center', 'top', 'bottom', 'left', 'right'], 'text-radial-offset': .9, 'symbol-sort-key': ['get', 'z'], 'text-padding': 2 }) }, 'pins')
      map.addLayer({ id: k + 'n', type: 'symbol', source: k, filter: is('p'), layout: text(13, { 'text-anchor': 'left', 'text-justify': 'left', 'text-offset': [.8, 0], 'text-optional': true }) }, 'pins')
    } else { if (s.was !== t.geo) s.setData(t.geo); map.moveLayer(k + 'f', 'dots'); for (const p of 'hl') map.moveLayer(k + p, 'tall'); for (const p of 'ptn') map.moveLayer(k + p, 'pins') }
    map.getSource(k).was = t.geo; const put = (p, n, v) => map.setPaintProperty(k + p, n, v), on = c => t.on.includes(c), edge = rim1(t.c), line = ['coalesce', ['get', 'lc'], t.c]
    for (const [p, c] of [['f', 'f'], ['h', 'l'], ['l', 'l'], ['p', 'p'], ['n', 'p'], ['t', 't']]) see(k + p, on(c))
    put('f', 'fill-color', t.own ? ['coalesce', ['get', 'c'], t.c] : t.c); put('f', 'fill-opacity', ['*', t.f / 100, ['coalesce', ['get', 'o'], 1]]); const wide = ['interpolate', ['linear'], ['zoom'], 5, t.w * .7, 10, t.w, 15, t.w * 1.5], ring = ['interpolate', ['linear'], ['zoom'], 5, t.w * .7 + 1.6, 10, t.w + 2.4, 15, t.w * 1.5 + 3], o = ['*', t.s / 100, ['coalesce', ['get', 'q'], 1]]
    put('l', 'line-color', t.own ? line : t.c); put('l', 'line-width', wide); put('l', 'line-opacity', o); put('l', 'line-dasharray', DASH[t.d] ?? undefined); put('h', 'line-color', edge); put('h', 'line-width', ring); put('h', 'line-opacity', ['*', .5, o]); put('h', 'line-dasharray', DASH[t.d] ? DASH[t.d].map(v => v * t.w / (t.w + 2.4)) : undefined)
    put('p', 'circle-color', t.own ? ['coalesce', ['get', 'c'], t.c] : t.c); put('p', 'circle-stroke-color', edge); put('p', 'circle-opacity', t.s / 100); for (const p of 'tn') { put(p, 'text-color', t.c); put(p, 'text-halo-color', edge === '#ffffff' ? 'rgba(255,255,255,.85)' : 'rgba(8,10,18,.82)'); put(p, 'text-halo-width', 1.8); put(p, 'text-opacity', Math.max(.35, t.s / 100)) }
  }
  held = ids
}
// District numbers. In a small state they're nudged apart so none hides another. In a crowded one, the largest districts keep theirs until he zooms in.
let labels = []
export async function stencil(l, breathe, still) { for (const t of l) { await breathe(); if (!still()) return; if (!map.hasImage('n:' + t)) map.addImage('n:' + t, tag(t, 'n'), { pixelRatio: 2 }) } }   // ahead of time
export const names = list => { labels = list.filter(x => x.at); map.setLayoutProperty('names', 'icon-allow-overlap', labels.length < 20); spread() }
function spread() {
  const few = labels.length < 20, p = labels.map(l => { const q = map.project(l.at); return { x: q.x, y: q.y, w: 7 + 4.6 * big() * String(l.t).length, still: q } }), high = 19 * big()
  if (few) for (let r = 0; r < 24; r++) { let hit = false; for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) { const a = p[i], b = p[j], dx = a.x - b.x, dy = a.y - b.y, ox = a.w + b.w - Math.abs(dx), oy = high - Math.abs(dy); if (ox > 0 && oy > 0) { hit = true; if (ox < oy * 1.6) { const s = (dx < 0 ? -1 : 1) * ox / 2; a.x += s; b.x -= s } else { const s = (dy < 0 ? -1 : 1) * oy / 2; a.y += s; b.y -= s } } } if (!hit) break }
  set('names', { type: 'FeatureCollection', features: labels.map((l, i) => { const q = p[i], far = Math.hypot(q.x - q.still.x, q.y - q.still.y); return { type: 'Feature', properties: { i: 'n:' + l.t, k: -(l.size ?? 0) }, geometry: { type: 'Point', coordinates: far > 1 && far < 40 ? map.unproject([q.x, q.y]).toArray() : l.at } } }) })
}
let counties
// ---- the state's own shapes: precincts, blocks, county and district lines ----
let shown = '-', turn = 0
// The map library ignores a new address for any tile still on its way, so a new one waits until the last ones have landed
const fresh1 = k => map.style.tileManagers[k]?.clearTiles(), due = new Map(), settle = k => { if (due.has(k) && map.isSourceLoaded(k)) { const u = due.get(k); due.delete(k); map.getSource(k).setTiles([u]) } }, swap = (k, u) => { due.set(k, u + '/{z}/{x}/{y}'); settle(k) }
export function ground(st) { if (shown === st) return; shown = st; if (ghost) { ghost = false; for (const k of ['units', 'pieces']) { see(k, false); map.setPaintProperty(k, 'fill-opacity', full.area) } rule() } for (const [s, l] of [['units', 'p'], ['blocks', 'b']]) map.removeFeatureState({ source: s, sourceLayer: l }); inks.length = 0; dyed.clear(); for (const k of ['units', 'blocks', 'counts', 'dist']) fresh1(k); swap('units', `wp://u/${st}/0`); swap('blocks', `wp://b/${st}/0`); swap('counts', `wp://n/${st}/0`); swap('dist', 'wp://d/-/0'); plots() }
export const places = (st, place) => shapes({ do: 'place', st, place }).then(() => { if (shown === st) swap('units', `wp://u/${st}/${++turn}`) })
export function districts(P) {   // hand the worker who is in which district, then ask for fresh lines
  if (!P) return swap('dist', `wp://d/-/${++turn}`); assign(P.L.st, P.d.slice(), [...P.split.values()].map(o => ({ u: o.u, d: o.d.slice() }))); swap('dist', `wp://d/${P.L.st}/${++turn}`); let k = P.split.size; for (const u of P.split.keys()) k = (k * 31 + u) % 1e9; if (k !== torn) { torn = k; plots() }
}
const assign = (st, d, split) => shapes({ do: 'assign', st, d, split }, [d.buffer, ...split.map(o => o.d.buffer)])
// While exploring, light shapes draw the whole state. Close up, exact ones load behind them and take over only when every piece has landed, so nothing blinks
let exact = false, close = false, bare = false
const full = { area: .78, flip: 1, mask: 1, land: 1, lines: 1, glow: .7, pick: 0, seats: .78, flip2: 1, mask2: 1, land2: 1, dist: 1, dglow: .7 }, LIGHT = ['area', 'flip', 'mask', 'land', 'lines', 'glow', 'pick'], SHARP = ['seats', 'flip2', 'mask2', 'land2', 'dist', 'dglow']
const landed = () => ['seats', 'dist'].every(k => !due.has(k) && map.isSourceLoaded(k)), take = () => { if (exact && !close && !flight && map.getZoom() >= SOON && landed()) { close = true; veil() } }
function veil() { const v = exact && close, put = (l, o) => map.setPaintProperty(l, `${map.getLayer(l).type}-opacity`, o); for (const l of LIGHT) put(l, v ? ['step', ['zoom'], full[l], NEAR, 0] : full[l]); for (const l of SHARP) put(l, !exact ? full[l] : v ? ['step', ['zoom'], 0, NEAR, full[l]] : 0) }
// The white outline of whatever is under the pointer. Every district's border is on the map already, so this one only has to be switched on. A filter would have the whole state cut into tiles again for each district he crosses
let picked = null
export function pick(d) {
  if (d === picked) return; const mark = (id, p) => map.setFeatureState({ source: 'area', id }, { p }); if (picked !== null) mark(picked, 0); if (d !== null) mark(d, 1)
  if ((d === null) !== (picked === null)) { full.pick = d === null ? 0 : 1; map.setPaintProperty('pick', 'line-opacity', full.pick && exact && close ? ['step', ['zoom'], 1, NEAR, 0] : full.pick) } picked = d
}
const working = () => { for (const l of ['seats', 'flip2']) see(l, exact && !bare && !flight); for (const l of ['dist', 'dglow']) map.setLayerZoomRange(l, exact ? flight ? 24 : SOON : 0, 24) }   // exact shapes load only while they're wanted
export const fills = v => { bare = !v; see('area', v); see('flip', v); working() }   // the districts' own colors, on or off
export function precise(st, d, split, edge) {
  const on = !!st; if (!on && !exact) return; exact = on; close = false; veil(); working()
  if (!on) { for (const k of ['land2', 'mask2']) set(k); swap('seats', 'wp://a/-/0'); return districts(null) }
  assign(st, d, split); swap('dist', `wp://d/${st}/${++turn}`); swap('seats', `wp://a/${st}/${turn}`); if (edge) { set('land2', { type: 'Feature', properties: {}, geometry: edge }); set('mask2', outside(edge)) }
}
export const colored = () => exact && close && map.getZoom() >= NEAR ? ['seats'] : ['area']   // which layer's colors he's looking at
const glide = () => { if (!exact) return; close = false; veil(); working() }   // a flight moves faster than exact shapes can load, so it keeps the light ones
const worn1 = new Map(); export const paint = (d, k) => { const c = hair(k, +d || 0); if (worn1.get(d) === c) return; worn1.set(d, c); map.setFeatureState({ source: 'area', id: d }, { c }); map.setFeatureState({ source: 'seats', sourceLayer: 'a', id: d }, { c }) }
export const see = (l, v) => { if (ghost && l === 'units') { ghost = false; for (const k of ['units', 'pieces']) map.setPaintProperty(k, 'fill-opacity', full.area); if (!v) see('pieces', false); rule() } map.setLayoutProperty(l, 'visibility', v ? 'visible' : 'none') }
// Precincts and their borders can load before he needs them: the layers are there, but perfectly clear. Whoever shows or hides precincts next ends it
let ghost = false, fineO = 0
export function ghosts() { if (ghost) return; for (const k of ['units', 'pieces']) { map.setPaintProperty(k, 'fill-opacity', 0); see(k, true) } ghost = true; rule() }
// Precincts go away, unless they're already only waiting. From close in, waiting would mean loading more and more of them, so it ends
export const unseen = () => { if (!ghost) for (const k of ['units', 'pieces']) see(k, false) }
const enough = () => { if (ghost && home && map.getZoom() > home.zoom + 1.6) see('units', false) }
// The worker works out a map's district lines before it's opened
export const rehearse = P => shapes({ do: 'warm', st: P.L.st, d: P.d.slice(), split: [...P.split.values()].map(o => ({ u: o.u, d: o.d.slice() })) }).catch(() => 0)
let lain = null
export function land(shape) {   // everything outside this outline goes dark
  if (lain === shape) return; lain = shape; set('land', { type: 'Feature', properties: {}, geometry: shape }); set('mask', outside(shape))
}
const outside = g => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-200, -5], [10, -5], [10, 80], [-200, 80], [-200, -5]].map(([x, y]) => [Math.max(-179.99, x), y]), ...(g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => p[0]).filter(r => r.length > 3)] } })
export function fit(shape, st, ms = 0) {   // frame the real outline as it will sit on screen, not just its box
  let k = corners.get(shape); if (!k) corners.set(shape, k = measure(shape, st)); const { pts, few, mid } = k
  now = st; home = { pts, zoom: 0, few, tilt: st === 'AK' || st === 'HI' ? 0 : (mid * 360 - 180 + 96) * .6 }; if ($('map').clientWidth) goHome(ms); else look(); around(st); if (low) map.getSource('streets')?.setTiles([`wp://r/${st}/0/{z}/{x}/{y}`])
}
const corners = new WeakMap(); function measure(shape, st) {   // pts: the corners of the tightest shape around the state, which is all that turning and framing it needs. few: a spread of points along its edge
  const all = []; for (const p of shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates) for (let i = 0; i < p[0].length; i += p[0].length > 400 ? 5 : 1) { const [x, y] = p[0][i]; if (!(st === 'AK' && x > 0) && !(st === 'HI' && x < -161)) all.push([x / 360 + .5, (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360))) / 360]) }
  const step = Math.ceil(all.length / 260), few = all.filter((_, i) => i % step === 0).map(([x, y]) => new gl.MercatorCoordinate(x, y).toLngLat()), l = all.sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const h = []; for (const p of l) { while (h.length > 1) { const a = h.at(-2), b = h.at(-1); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop() } h.push(p) } return h }
  return { pts: [...half(l), ...half([...l].reverse())], few, mid: (l[0][0] + l.at(-1)[0]) / 2 }
}
// How much of the map's left side an open card covers
function covered() { const n = $('note'), m = $('map').getBoundingClientRect(), c = n.getBoundingClientRect(); return n.hidden || c.height < m.height * .5 || c.left > m.right - 9 || c.right < m.left + 9 || c.top > m.bottom - 9 ? 0 : Math.min(m.width * .46, c.right - m.left - 20) }
function frame(bearing) {
  const t = bearing * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); let a = 9, b = 9, x = -9, y = -9
  for (const [u, v] of home.pts) { const p = c * u + s * v, q = c * v - s * u; if (p < a) a = p; if (p > x) x = p; if (q < b) b = q; if (q > y) y = q }
  const el = $('map'), slim = innerWidth <= 640, w = el.clientWidth - (slim ? 22 : 44), h = el.clientHeight - (slim ? 118 : 44), room = covered(), side = innerWidth > 700 ? 60 : 0, k = Math.min((w - side - room) / (x - a), h / (y - b)), p = (a + x - room / k) / 2, q = (b + y) / 2   // leave room for an open panel
  return { center: new gl.MercatorCoordinate(c * p - s * q, s * p + c * q).toLngLat(), zoom: Math.log2(k / 512) }
}
function aim(bearing, pitch, box) {   // tilted land takes less room, so measure it where it would stand and step closer. box: the room it may fill, and how far off the middle
  const c = frame(bearing), el = $('map'), left = covered(), slim = innerWidth <= 640, [w, h, ox, oy] = box ?? [el.clientWidth - (slim ? 24 : 110) - left, el.clientHeight - (slim ? 116 : 90), (slim ? 0 : 28) - left / 2, 0], was = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }; let { center, zoom } = c; measuring = true
  for (let i = 0; i < 6; i++) { map.jumpTo({ center, zoom, bearing, pitch }); let a = 1e9, b = 1e9, x = -1e9, y = -1e9; for (const q of home.few) { const p = map.project(q); if (p.x < a) a = p.x; if (p.x > x) x = p.x; if (p.y < b) b = p.y; if (p.y > y) y = p.y } center = map.unproject([(a + x) / 2 + ox, (b + y) / 2 + oy]); zoom += Math.log2(Math.min(w / (x - a), h / (y - b))) * .85 }
  map.jumpTo(was); measuring = false; return { center, zoom }
}
let turned = 0; export const spin = deg => { if (turned !== deg) { turned = deg; if (home) goHome(600) } }   // one twist puts south at the top
let sized = ''; const boxed = () => `${$('map').clientWidth}x${$('map').clientHeight}`
export const refit = () => { if (sized !== boxed()) goHome(0) }   // a map that was framed before its box had this shape
export function goHome(ms = 500) { if (!home || !$('map').clientWidth) return; if (sized !== boxed()) { map.resize(); sized = boxed() } const bearing = (up ? 0 : home.tilt) + turned, c = three ? aim(bearing, 58) : frame(bearing); if (Math.abs(home.zoom - c.zoom) > .01 || !home.zoom) { home.zoom = c.zoom; look() } map.easeTo({ ...c, bearing, pitch: three ? 58 : 0, duration: ms }); if (three) setTimeout(sliders, ms + 50) }
export const north = () => { up = !up; $('mNorth').setAttribute('aria-pressed', up); goHome(400) }
export const is3d = () => three, homeZoom = () => home?.zoom ?? 6
export function solid(v, all) {   // close up, the land tilts where he is. From farther out, the whole state does
  const near = !all && home && map.getZoom() > home.zoom + .5; three = v; raise(); if (LOOK().live) look(); shade(); credit(streets() && !!laid); $('m3d').setAttribute('aria-pressed', v); $('tilt').hidden = !v; map.setTerrain(v ? { source: 'dem', exaggeration: S.set.height } : null); crisp(); if (!near) return goHome(900); map.easeTo({ pitch: v ? 58 : 0, duration: 700 }); setTimeout(sliders, 750)
}
function sliders() { $('tiltV').value = map.getPitch(); $('turnV').value = map.getBearing() }
$('tiltV').oninput = e => map.jumpTo({ pitch: +e.target.value }); $('turnV').oninput = e => turned ? sliders() : map.jumpTo({ bearing: +e.target.value })   // upside down stays upside down
// ---- the Streets background ----
let lost = false, street, laid = '', bringing = false, vivid = false
// When the street service doesn't answer, main roads kept with WarPig stand in for it, and it's tried again every few minutes
let low = false, slips = 0, pause = 0, soon, came = false, waiting1
const arm = () => { clearTimeout(waiting1); waiting1 = setTimeout(() => { if (came || low || !streets()) return; away() ? arm() : stumble() }, 12000) }   // not one piece in twelve seconds counts as no answer
function stumble(t) { if (away()) return false; if (low) sorry('streets'); if (low || !streets() || t && navigator.onLine && ++slips < 5) return low; pause = 1; change(true); say(navigator.onLine ? 'The street service isn\u2019t answering, so these are the main roads' : 'No internet, so these are the main roads'); return true }   // one lost tile is only asked for again
async function change(v) { low = v; slips = 0; missed.delete('streets'); clearTimeout(soon); while (bringing) await new Promise(r => setTimeout(r, 50)); for (const l of ours()) map.removeLayer(l); if (map.getSource('streets')) map.removeSource('streets'); laid = ''; if (streets()) await lay(); if (v) soon = setTimeout(again, 6e4 * (pause = Math.min(15, pause * 2))) }
async function again() {   // the full streets come back once a real piece of them arrives in good time
  clearTimeout(soon); if (!low) return; let ok = false
  if (navigator.onLine) try {
    const o = { cache: 'no-store', signal: AbortSignal.timeout(8000) }, { tiles } = await (await fetch(street.TILES, o)).json(), z = Math.max(0, Math.min(14, Math.floor(map.getZoom()))), { x, y } = gl.MercatorCoordinate.fromLngLat(map.getCenter())
    ok = (await fetch(tiles[0].replace('{z}', z).replace('{x}', Math.floor(x * 2 ** z)).replace('{y}', Math.floor(y * 2 ** z)), o)).ok
  } catch { /* still down */ }
  if (ok) change(false); else soon = setTimeout(again, 6e4 * (pause = Math.min(15, pause * 2)))
}
// ---- buildings, whenever he's in 3D ----
let tall = false, lot = '', torn = 0, deep = false
export const standing = () => tall && map.getZoom() >= 13
function raise() {   // up or down, on any background
  const v = three && !!S.set.houses; for (const l of ['tall', 'tallb']) see(l, v); if (v === tall) return plots(); tall = v; bare3(); if (v) { plots(); dispatchEvent(new Event('tall')); if (map.getZoom() < 12.7 && !flight && !told) { told = true; setTimeout(() => { if (tall && map.getZoom() < 12.7) say('Buildings appear as you zoom in') }, 1100) } }
}
// A word when buildings are slow to arrive, or when there are none to show here
let fresh = false, none = false, slowly
function glance() { fresh = true; clearTimeout(slowly); if (standing() && !flight && !map.isSourceLoaded('house')) slowly = setTimeout(() => { if (standing() && !lost && !map.isSourceLoaded('house')) say('Loading buildings\u2026') }, 1600) }
function search() { fresh = false; if (none || !standing() || flight || map.getZoom() < 14 || missed.has('house') || due.has('house') || map.queryRenderedFeatures({ layers: ['tall', 'tallb'], validate: false }).length) return; none = true; say(thinned() && ['p', 'b'].some(sourceLayer => map.querySourceFeatures('house', { sourceLayer, validate: false }).length) ? 'Only small buildings here, hidden to keep the map smooth' : 'No buildings are mapped here') }
let told = false, thinner = 0; const thinned = () => slow > 1 || S.set.quality === 'light', thin = () => { const k = thinned() ? slow > 2 ? 2 : 1 : 0; if (k === thinner) return; thinner = k; for (const l of ['tall', 'tallb']) map.setFilter(l, k ? ['any', ['>=', ['get', 'a'], k > 1 ? 400 : 110], ['>=', ['get', 'h'], k > 1 ? 15 : 9]] : null) }
export const bare3 = () => { for (const l of ['p', 'b']) map.removeFeatureState({ source: 'house', sourceLayer: l }) }   // back to plain walls
export const raised = () => tall
export const stain = (l, id, c) => { if (tall) map.setFeatureState({ source: 'house', sourceLayer: l, id }, { c }) }
export const sink = v => { if (deep !== v) { deep = v; plots() } }   // true while every block has a color of its own
function plots() { if (!tall) return; const want = shown === '-' ? 'h/-/0' : controls.drawing ? `${deep ? 'j' : 'k'}/${shown}/${torn}` : `h/${shown}/0`; if (want !== lot) { lot = want; swap('house', `wp://${want}`) } }
// The building under a finger, front to back: its precinct, its block, and the spot it stands on
export function building(p) {
  if (!standing()) return null; const f = map.queryRenderedFeatures([p.x, p.y], { layers: ['tall', 'tallb'], validate: false })[0]; if (!f) return null
  const r = (f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates[0])[0]; let x = 0, y = 0; for (let i = 1; i < r.length; i++) { x += r[i][0]; y += r[i][1] } return { u: f.properties.u, g: f.properties.g - 1, at: [x / (r.length - 1), y / (r.length - 1)] }
}
let slim = false; export const lite = v => { if (slim !== v) { slim = v; see('county', !v); look() } }   // counties need thinner borders than districts
export const strong = v => { if (vivid !== v) { vivid = v; look() } }   // precinct shading needs more color than districts do
const ours = () => map.getLayersOrder().filter(l => l.startsWith('st-')), streets = () => S.set.streets && !S.set.topo, above = () => S.set.sat && !S.set.topo && !S.set.streets, soft = k => (S.set.soft?.[k] ?? 100) / 100, dark = () => LOOK().id === 'night'
// What his look changes while streets are showing: light land, quieter shading, and lines that stand clear of the roads
const wear = () => { const l = LOOK(); if (above()) return { ...l, id: l.id + '+sat', back: '#10160f', land: '#2b332c', pale: '#4a524b', veil: '#0b0f0b', line: '#14151a', fine: '#fdf3dc', fineO: .8, county: '#fff3d6', countyO: .6, glow: ['#fff', 8, 4, .6] }; if (!streets() || !street) return l; const C = street.palette(l.id), n = dark(); return { ...l, id: l.id + '+streets', house: C.wall, back: C.land, land: C.land, pale: C.land, veil: C.veil, line: n ? l.line : '#17181d', fine: n ? '#aab6e6' : '#30313a', fineO: n ? .5 : .85, county: n ? '#b3a9dd' : '#4c3f63', countyO: .55, glow: n ? l.glow : ['#fff', 9, 3, .85], shadow: n ? 'rgba(0,0,0,.6)' : 'rgba(84,78,104,.5)', high: n ? 'rgba(150,170,230,.12)' : 'rgba(255,255,255,.55)', accent: n ? 'rgba(0,0,0,.25)' : 'rgba(96,86,76,.2)' } }
async function lay() {   // put the street layers in place, each group at its own depth
  if (bringing) return; bringing = true
  try {
    street ??= await import('./streets.js'); const id = dark() ? 'night' : 'day'; if (laid !== id) {
      for (const l of ours()) map.removeLayer(l); for (const i of map.listImages()) if (/^(shield|poi)-/.test(i)) map.removeImage(i); laid = id
      if (!map.getSource('streets')) { came = false; if (!low) arm(); map.addSource('streets', low ? cut('r', now, 0) : { type: 'vector', url: street.TILES }) } const g = street.layers(street.palette(LOOK().id)); for (const [k, before] of [['under', 'area'], ['over', 'mesh'], ['top', 'mask']]) for (const l of g[k]) map.addLayer(l, before)
    }
  } finally { bringing = false } look()
}
// Photographs from above, by the US Geological Survey. They only load when he picks them
const PHOTO = 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'
function photos(v) { if (v && !map.getSource('photo')) { map.addSource('photo', { type: 'raster', tiles: [PHOTO], tileSize: 256, maxzoom: 16 }); map.addLayer({ id: 'photo', type: 'raster', source: 'photo', paint: { 'raster-fade-duration': 150 } }, 'tint') } if (map.getLayer('photo')) see('photo', v) }
// Reservations and other tribal lands: hatched, so the districts' colors still show through
let tribes = 0
async function tribal(v) {
  if (v && !tribes) { tribes = 1; try { const l = await load('data/tribal.json'), f = l.map(x => ({ type: 'Feature', properties: { n: x.n }, geometry: { type: 'MultiPolygon', coordinates: x.p.map(p => p.map(r => { const o = []; let a = 0, b = 0; for (let i = 0; i < r.length; i += 2) o.push([(a += r[i]) / 1e4, (b += r[i + 1]) / 1e4]); return o })) } }))
    map.addSource('tribal', { type: 'geojson', data: { type: 'FeatureCollection', features: f }, tolerance: .3 }); map.addSource('tnames', { type: 'geojson', data: { type: 'FeatureCollection', features: l.map(x => ({ type: 'Feature', properties: { i: 'c:' + x.n, k: -x.a }, geometry: { type: 'Point', coordinates: x.at } })) } })
    map.addLayer({ id: 'tribal', type: 'fill', source: 'tribal', paint: { 'fill-pattern': 'hatch' } }, 'mesh'); map.addLayer({ id: 'tribe', type: 'line', source: 'tribal', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffcf7a', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, .8, 12, 2.2] } }, 'mesh'); map.addLayer({ id: 'tnames', type: 'symbol', source: 'tnames', minzoom: 6, layout: { 'icon-image': ['get', 'i'], 'icon-padding': 3, 'symbol-sort-key': ['get', 'k'] } }, 'towns'); tribes = 2; look() } catch { tribes = 0; say('Tribal lands need the internet the first time') } }
  if (tribes === 2) { for (const l of ['tribal', 'tribe', 'tnames']) see(l, v && (l !== 'tnames' || S.set.towns)); if (v) { map.setPaintProperty('tribal', 'fill-opacity', .75 * soft('tribal')); map.setPaintProperty('tribe', 'line-opacity', soft('tribal')) } }
}
// ---- population numbers: counties and cities from afar, precincts and blocks once they're big enough to hold one ----
let hushed = false; export const hush = v => { if (hushed !== v) { hushed = v; if (map) look() } }   // some challenges hide how many people live where
const shows = k => !hushed && !!S.set['pop' + k], WARM = ['#ffe3b3', '#8a4a06']
function tally() {
  const on = ['C', 'T', 'P', 'B'].filter(shows); for (const k of ['C', 'T', 'P', 'B']) see('pop' + k, on.includes(k)); if (!on.length) return
  const road = streets() && !!laid, l = LOOK(), C = road && street.palette(l.id), [ink, edge] = C ? [C.ink, C.halo] : l.label, [soft, edge2] = C ? [C.ink2, C.halo] : l.town, bold = [road ? 'Roboto Medium' : 'Cabin Bold'], name = [road ? 'Roboto' : 'Cabin']
  for (const k of on) {
    const set = (p, v) => map.setPaintProperty('pop' + k, p, v), lay = (p, v) => map.setLayoutProperty('pop' + k, p, v), named = k === 'C' || k === 'T'
    lay('text-size', { C: 13.5, T: 12.5, P: 12, B: 11 }[k] * big()); lay('text-font', bold); lay('text-field', k === 'B' ? ['number-format', ['get', 'n'], { locale: 'en-US' }] : named && S.set.towns ? ['format', ['get', 't'], { 'text-font': ['literal', k === 'C' ? bold : name], 'font-scale': k === 'C' ? .86 : 1 }, '\n', {}, ['get', 'n'], {}] : ['get', 'n'])
    set('text-color', k === 'B' ? soft : k === 'P' ? C ? WARM[+(l.id !== 'night')] : l.id === 'atlas' ? WARM[1] : WARM[0] : ink); set('text-halo-color', k === 'B' ? edge2 : edge)
  }
  import('./counts.js').then(m => m.fill(now)).catch(() => 0)
}
// Precinct and block lines show when he asks for them, or when there are numbers to hold
const wanted = { fine: false, mesh: false }; export const edge = (l, v) => { wanted[l] = !!v; rule() }
const fineOn = () => wanted.fine || shows('P')
function rule() { see('fine', ghost || fineOn()); map.setPaintProperty('fine', 'line-opacity', ghost && !fineOn() ? 0 : fineO); see('mesh', wanted.mesh || shows('B')) }
// The mountains show when he turns them on, and wherever they're the point: the topographic map, 3D, and the challenge about the Blue Ridge
const hilly = () => !!(S.set.relief || S.set.topo || three || S.draw?.ch === 'od.ridge') && !above(), shade = () => see('hills', hilly())
// ---- looks painted live ----
// The districts are drawn in flat colors, and atelier.js turns that picture into watercolor, glass and the rest. Only over the plain background, seen from straight above
const FLAT = 'rgb(1,2,3)'   // marks what's outside
let art, easel, ready, late = [], coarse = false, last1 = 0
const plain = () => !!LOOK().live && !S.set.topo && !streets() && !above() && !three && !pale && !vivid && !slim
export const painted = () => plain() && !!art?.ART[LOOK().id]
async function brushes() {
  art = null; try { const m = await import('./atelier.js'), sea = { 'fill-color': ['case', ['has', 'w'], FLAT, FLAT], 'fill-antialias': false }   // a color that could vary keeps the water from being drawn before the districts
    map.addLayer({ id: 'art0', type: 'custom', renderingMode: '2d', render: g => { if (painted()) look1(g, 'dry') } }, 'hills')   // the districts, before any water
    map.addLayer({ id: 'bay', type: 'fill', source: 'water', maxzoom: 12, layout: { visibility: 'none' }, filter: map.getFilter('water'), paint: sea }, 'hills'); map.addLayer({ id: 'bay2', type: 'fill', source: 'blocks', 'source-layer': 'w', minzoom: 12, layout: { visibility: 'none' }, paint: sea }, 'hills')
    map.addLayer({ id: 'art', type: 'custom', renderingMode: '2d', onAdd(_, g) { easel = m.studio(g) }, onRemove() { easel = null }, render: g => { if (painted()) stroke(g) } }, 'hills'); map.addLayer({ id: 'art2', type: 'custom', renderingMode: '2d', render: g => { if (painted() && ready) again1(g) } }, 'cnames'); art = m; look()
  } catch (e) { console.warn('Looks are using plain colors here.', e.message) }
}
// The mountains' shading spills past the state, so the outside is painted once more on top of it
const again1 = g => { try { easel.paint({ ...ready, into: g.getParameter(g.FRAMEBUFFER_BINDING), outside: true }) } catch { /* the first coat stays */ } }
const grain = g => { const w = g.drawingBufferWidth, r = w / map.getCanvas().clientWidth; return [w, g.drawingBufferHeight, r, r > 1.3 ? 2 : 1] }, look1 = (g, name) => { const [w, h, , step] = grain(g); if (!easel) return; easel.size(w, h, step); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, easel.tex[name]); g.copyTexSubImage2D(g.TEXTURE_2D, 0, 0, 0, 0, 0, w, h) }
function stroke(g) {
  const box = map.getCanvas(), cw = box.clientWidth, [, , r, step] = grain(g), into = g.getParameter(g.FRAMEBUFFER_BINDING), W = LOOK().water
  const t = performance.now(), going = map.isMoving(); if (going && t - last1 < 400) { late.push(t - last1); if (late.length > 14) { late.shift(); coarse = late.reduce((a, b) => a + b) / 14 > (coarse ? 30 : 42) } } else if (!going) late = []; last1 = t   // a small computer paints at half the detail while the map moves
  try {
    look1(g, 'wet'); easel.pour(step, r, LOOK().coast); easel.measure(step)
    const z = map.getZoom(), L = Math.floor(z), c = map.unproject([cw / 2, box.clientHeight / 2]), k = 512 * 2 ** L, y = (1 - Math.asinh(Math.tan(c.lat * Math.PI / 180)) / Math.PI) / 2, b = map.getBearing() * Math.PI / 180
    easel.paint(ready = { look: LOOK().id, ratio: r, step, into, river: S.set.water && [1, 3, 5].map(i => parseInt(W.slice(i, i + 2), 16) / 255), half: coarse && going, at: [(c.lng + 180) / 360 * k % 4096, y * k % 4096], zoom: 2 ** (z - L), spin: [Math.cos(b), -Math.sin(b)], strong: S.set.strength / 100 })
  } catch (e) { console.warn('This look needs its plain colors here.', e.message); g.bindFramebuffer(g.FRAMEBUFFER, into); art = null; setTimeout(look) }
}
let tiles = ''
export function look() {
  if (!map) return; const s = S.set, T = s.topo, G = streets(), A = above(), [lo, hi] = LAND[now]; if (art === undefined && plain()) brushes(); const Q = painted(), edge = Q ? LOOK().edge : [1, 1]; photos(A); tribal(!!s.tribal); if (G && laid !== (dark() ? 'night' : 'day')) lay()
  const on = G && !!laid; for (const l of ours()) see(l, on && (l !== 'st-county' || s.towns && !shows('C')) && !(shows('T') && /^st-(city|town|village)$/.test(l))); map.setPaintProperty('hills', 'hillshade-exaggeration', (on ? .5 : .85) * soft('relief')); document.body.classList.toggle('streets', on); raise(); thin(); tally(); rule(); credit(on)
  shade(); see('tint', T); for (const l of ['water', 'wet', 'streams']) see(l, !on && !A && (s.water || T) && !(Q && l !== 'streams')); if (easel) { const M = Q && hilly(); see('art0', Q); see('art', Q); see('art2', M); for (const l of ['mask', 'mask2']) see(l, !Q || M); for (const l of ['bay', 'bay2']) see(l, Q && !!s.water); } for (const l of ['land', 'land2']) see(l, !Q); for (const l of ['water', 'wet']) map.setPaintProperty(l, 'fill-opacity', .9 * soft('water')); for (const l of ['water', 'wet']) map.setPaintProperty(l, 'fill-color', T ? '#2f6f9f' : LOOK().water); map.setPaintProperty('streams', 'line-color', T ? '#2f6f9f' : LOOK().stream); const z = home?.zoom ?? 6; map.setPaintProperty('streams', 'line-opacity', T ? .9 * soft('water') : ['interpolate', ['linear'], ['zoom'], z + .35, 0, z + 1.1, .75 * soft('water')]); see('towns', s.towns && !on && !shows('T')); see('cnames', s.towns && !on && !shows('C'))
  if (T) map.setPaintProperty('tint', 'color-relief-color', ['interpolate', ['linear'], ['elevation'], ...RAMP.flatMap(([t, c]) => [(lo + (hi - lo) * t) / 3.28084, c])])
  const c = T || s.contours, r = s.ridges, t = `topo://{z}-{x}-{y}/${c ? 1 : 0}${r ? 1 : 0}${hi - lo < 1000 ? 10 : hi - lo < 2500 ? 5 : 1}`; see('topo', c || r); map.setPaintProperty('topo', 'raster-opacity', soft('lines')); if ((c || r) && t !== tiles) { tiles = t; map.getSource('topo').setTiles([t]) }
  full.area = full.seats = Q ? 1 : pale ? .12 : T ? controls.drawing ? .3 : 0 : s.strength / (on || A ? vivid ? 150 : 225 : 100); for (const l of ['units', 'pieces', 'blocks']) map.setPaintProperty(l, 'fill-opacity', ghost && l !== 'blocks' ? 0 : full.area); for (const l of ['lines', 'dist']) map.setPaintProperty(l, 'line-width', slim && l === 'lines' ? ['interpolate', ['linear'], ['zoom'], 5, T ? 1 : .6, 10, T ? 2.4 : 1.7] : ['interpolate', ['linear'], ['zoom'], 6, T ? 2.6 : 1.8 * edge[0], 10, T ? 4.4 : 3.6 * edge[0], 15, T ? 6 : 5 * edge[0]])
  dress(); const w = wear(), dark1 = Q ? 1.9 : 1; full.lines = full.dist = soft('dist') * edge[1]; if (w.glow) full.glow = full.dglow = w.glow[3] * soft('dist'); map.setPaintProperty('county', 'line-opacity', w.countyO * soft('county')); map.setPaintProperty('city', 'line-opacity', .75 * soft('city')); fineO = ['interpolate', ['linear'], ['zoom'], 7.5, .12 * w.fineO * dark1 * soft('fine'), 10, .45 * w.fineO * dark1 * soft('fine')]; map.setPaintProperty('fine', 'line-opacity', ghost && !fineOn() ? 0 : fineO); map.setPaintProperty('dots', 'circle-opacity', soft('dots')); for (const l of ['tall', 'tallb']) map.setPaintProperty(l, 'fill-extrusion-opacity', soft('houses')); for (const l of ['land', 'land2']) map.setPaintProperty(l, 'fill-color', pale ? w.pale : w.land); full.mask = full.mask2 = on ? s.neighbors ? .35 : .68 : s.neighbors && !Q ? .72 : 1; veil(); if (three) map.setTerrain({ source: 'dem', exaggeration: s.height }); crisp(); controls.twoFingers = s.move === 'two'; controls.swipe = s.swipe === 'zoom' || s.move !== 'two' ? 'zoom' : 'move'; $('mTopo').setAttribute('aria-pressed', !!T)
}
// His look: background, borders, shading and labels
let worn = null, faced = null
async function letters(l) { try { await lettering(l); faced = l.id; worn = null; if (LOOK().id === l.id) dress() } catch { /* the usual lettering will do */ } }
function dress() {
  const l = wear(), Q = painted(), now1 = [l.id, l.sun, big(), Q].join(); if (l.face && faced !== l.id) letters(l); if (worn === now1) return; const set = (k, p, v) => map.setPaintProperty(k, p, v); $('state').style.background = l.back; set('bg', 'background-color', Q ? FLAT : l.back); for (const k of ['mask', 'mask2']) set(k, 'fill-color', Q ? FLAT : l.veil ?? l.back); set('lines', 'line-color', l.line); set('dist', 'line-color', l.line); set('mesh', 'line-color', l.fine)
  set('fine', 'line-color', l.fine); set('county', 'line-color', l.county); set('hills', 'hillshade-shadow-color', l.shadow); set('hills', 'hillshade-highlight-color', l.high); set('hills', 'hillshade-accent-color', l.accent)
  const wall = l.house ?? '#dcd6cb'; for (const k of ['tall', 'tallb']) set(k, 'fill-extrusion-color', ['case', ['==', ['feature-state', 'c'], null], wall, ['interpolate', ['linear'], .32, 0, ['to-color', ['feature-state', 'c'], wall], 1, wall]])
  for (const k of ['glow', 'dglow']) { see(k, l.glow && !Q); if (l.glow) { set(k, 'line-color', l.glow[0]); set(k, 'line-width', l.glow[1]); set(k, 'line-blur', l.glow[2]); full[k] = l.glow[3] } }
  for (const i of map.listImages()) if (i[1] === ':') map.removeImage(i)   // labels are drawn again in the new ink
  worn = now1; for (const k of ['names', 'towns', 'cnames', 'pins']) { const s = map.getSource(k), d = given.get(k); if (s && d) s.setData(d) }
}
addEventListener('look', () => { if (map) look() })
// Rivers, towns and county names arrive after the map does
let near
async function around(st) {
  if (near === st) return; near = st; for (const k of ['towns', 'cnames']) set(k)
  const point = (i, x, y, more) => ({ type: 'Feature', properties: { i, ...more }, geometry: { type: 'Point', coordinates: [x, y] } })
  set('water', `geo://water/${st}`)
  load('data/towns.json').then(t => { if (near !== st) return; const z = Math.floor(home.zoom), xs = home.few.map(p => p.lng).filter(x => x < 0).sort((a, b) => a - b), edge = (xs.at(-1) - (xs.at(-1) - xs[0]) * .1) * 1e3; map.setFilter('towns', ['<=', ['get', 'l'], ['step', ['zoom'], 0, z + 1, 1, z + 2, 2, z + 3, 3, z + 4, 4]]); set('towns', { type: 'FeatureCollection', features: t[st].map(([n, x, y, l], k) => x > edge ? point('u:' + n, x / 1e3, y / 1e3, { l, k, e: 1 }) : point('t:' + n, x / 1e3, y / 1e3, { l, k })) }) }).catch(() => 0)
  await new Promise(r => (window.requestIdleCallback ?? setTimeout)(r, { timeout: 1200 })); if (near !== st) return; counties ??= await load('data/counties.json'); if (near !== st) return; const f = Object.keys(FIPS).find(k => FIPS[k] === st), l = counties.objects.counties.geometries.filter(g => String(g.id).padStart(5, '0').startsWith(f)), all = l.map(g => g.properties.name), where = []; if (l.length > 1) for (const g of l) { where.push(spot(feature(counties, g).geometry)); await breath() } if (near !== st) return; set('cnames', { type: 'FeatureCollection', features: where.map((at, i) => { const g = l[i], n = +g.id % 1000 >= 500 && all.indexOf(all[i]) !== all.lastIndexOf(all[i]) ? `${all[i]} City` : all[i]; return at && point('c:' + n, ...at, { n }) }).filter(Boolean) })
}
// How high is the land under the pointer?
let last = 0
async function here(p) {
  const me = ++last, z = Math.max(5, Math.min(now === 'VA' ? 10 : 11, Math.floor(map.getZoom()))), { lng, lat } = map.unproject([p.x, p.y]), n = 2 ** z, x = (lng + 180) / 360 * n, y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n
  await new Promise(r => setTimeout(r, 60)); if (me !== last) return; const h = await ask({ url: where(`${z}-${Math.floor(x)}-${Math.floor(y)}`), at: [Math.floor(x % 1 * 512), Math.floor(y % 1 * 512)] }).catch(() => null); if (me === last && h >= 5700 && now === 'VA') dispatchEvent(new Event('peak')); if (me === last) $('alt').textContent = h === null ? '' : `${Math.max(0, Math.round(h)).toLocaleString('en-US')} ft here \u00B7 `
}
export const topo = () => backdrop(S.set.topo ? 'plain' : 'topo')
export const backdrop = k => { S.set.topo = k === 'topo' ? 1 : 0; S.set.streets = k === 'streets' ? 1 : 0; S.set.sat = k === 'sat' ? 1 : 0; keep(); look() }
export const BACKS = [['plain', 'Plain'], ['streets', 'Streets'], ['topo', 'Topographic'], ['sat', 'Satellite']]
const OSM = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">\u00A9 OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
let votesFrom = ''; export const thank = t => { if (votesFrom !== t) { votesFrom = t; if (map) credit(streets() && !!laid) } }   // whose votes are on screen, when their owner asks to be named
let aws = false; navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'spare' && !aws) { aws = true; if (map) credit(streets() && !!laid) } })
const credit = on => { const c = $('credit').lastElementChild, t = [votesFrom, on ? low ? `Main roads: US Census Bureau \u00B7 ${OSM}` : OSM : tall ? `Buildings: ${OSM}` : '', above() ? 'Photos: USGS The National Map' : '', aws ? 'Terrain: Tilezen on AWS, USGS' : 'Terrain: Mapterhorn, USGS'].filter(Boolean).join(' \u00B7 '); if (c.dataset.t !== t) { c.innerHTML = t; c.dataset.t = t } }
let pale = false; export const faint = v => { if (pale !== v) { pale = v; if (map) look() } }
export const picture = async () => { const b = await new Promise(r => { map.once('render', () => map.getCanvas().toBlob(r, 'image/png')); map.triggerRepaint() }), roads = streets() && laid || standing(), t = [votesFrom, roads ? '\u00A9 OpenStreetMap contributors, OpenFreeMap, OpenMapTiles' : '', low && streets() ? 'Main roads: US Census Bureau' : '', above() ? 'Photos: USGS The National Map' : ''].filter(Boolean); return t.length ? sign(b, t.join('  \u00B7  ')) : b }
async function sign(b, t) {   // a saved picture has to say where its streets, buildings or newer votes came from
  const i = await createImageBitmap(b), c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'), k = i.width / map.getCanvas().clientWidth; x.drawImage(i, 0, 0); x.font = `${11 * k}px Cabin, sans-serif`; const w = x.measureText(t).width + 12 * k
  x.fillStyle = dark() ? '#0b0f1ac0' : '#ffffffc0'; x.fillRect(i.width - w, i.height - 18 * k, w, 18 * k); x.fillStyle = dark() ? '#cdd5ec' : '#3c3b38'; x.textBaseline = 'middle'; x.fillText(t, i.width - w + 6 * k, i.height - 9 * k); return c.convertToBlob({ type: 'image/png' })
}
export async function sharp(to = 2.4) {   // the same picture with more detail, for one that will be enlarged
  const was = map.getPixelRatio(), k = Math.min(Math.max(3, to), Math.max(was, to)); if (k - was < .3) return picture()
  try { map.setPixelRatio(k); await new Promise(r => { const t = setTimeout(r, 6000); map.once('idle', () => { clearTimeout(t); r() }) }); return await picture() } finally { map.setPixelRatio(was) }
}
// The whole state, framed for a picture of w by h with room left for words at the top and the foot. Then the map goes back to where he was
export async function portrait(w, h, top, foot, side) {
  const el = $('map'), k = Math.max(w / el.clientWidth, h / el.clientHeight), was = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }, low1 = map.getMinZoom(), bearing = (up ? 0 : home.tilt) + turned, still = () => new Promise(r => { const t = setTimeout(r, 6000); map.once('idle', () => { clearTimeout(t); r() }); map.triggerRepaint() })
  try { map.setMinZoom(1); map.jumpTo({ ...aim(bearing, three ? 58 : 0, [(w - side * 2) / k, (h - top - foot) / k, 0, (foot - top) / 2 / k]), bearing, pitch: three ? 58 : 0 }); await still(); return await sharp(Math.min(4.2, Math.max(2.4, k))) } finally { map.jumpTo(was); map.setMinZoom(low1) }
}
// Where he's looking, in a few numbers for a link. Nothing if it's the whole state, the way it opened
export function whereAt() { if (!home || !map) return ''; const z = map.getZoom(), c = map.getCenter(), b = map.getBearing(), p = map.getPitch(); if (!three && Math.abs(z - home.zoom) < .08 && Math.abs(b - (up ? 0 : home.tilt) - turned) < .5) return ''; return `@${[c.lat.toFixed(4), c.lng.toFixed(4), z.toFixed(1), Math.round(b), Math.round(p)].join()}` }
export function goTo(t) { const [lat, lng, zoom, bearing = 0, pitch = 0] = t.split(',').map(Number); if (![lat, lng, zoom, bearing, pitch].every(Number.isFinite) || Math.abs(lat) > 85 || Math.abs(lng) > 180) return; if (pitch > 5 && !three) solid(true); setTimeout(() => map.jumpTo({ center: [lng, lat], zoom: Math.max(2, Math.min(18, zoom)), bearing, pitch: Math.max(0, Math.min(75, pitch)) }), pitch > 5 ? 950 : 0) }
export const height = ([x, y]) => map.queryTerrainElevation?.([x, y])

// ---- the flight over Virginia ----
const STOPS = [['The Eastern Shore', 37.27, -75.98, 9.4, 250], ['Hampton Roads', 36.95, -76.33, 9.6, 300], ['Richmond, on the Fall Line', 37.54, -77.44, 9.7, 285], ['Charlottesville, facing the Blue Ridge', 38.03, -78.48, 10.3, 290], ['Rockfish Gap, over the Blue Ridge', 38.03, -78.86, 11, 330], ['The Shenandoah Valley', 38.45, -78.87, 9.9, 215], ['Roanoke', 37.27, -79.94, 10.4, 235], ['Mount Rogers, Virginia\u2019s highest point, 5,729 feet', 36.66, -81.54, 11, 250], ['Cumberland Gap', 36.6, -83.68, 11, 290]]
let flight = 0
export function stopFlight() { if (flight) { flight = 0; glide(); map.stop(); $('says').style.opacity = 0 } }
export const flying = () => flight > 0
export async function fly(say) {
  dispatchEvent(new Event('flown'))
  const me = flight = Date.now(), was = three; glide(); if (!three) { three = true; $('m3d').setAttribute('aria-pressed', true); $('tilt').hidden = false; map.setTerrain({ source: 'dem', exaggeration: S.set.height }); raise(); if (LOOK().live) look(); shade() }
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  for (const [name, y, x, z, bearing] of STOPS) { if (flight !== me) return; say(name, true); const o = { center: [x, y], zoom: z, bearing, pitch: 66 }; calm ? map.jumpTo(o) : map.easeTo({ ...o, duration: 7000, easing: t => t * t * (3 - 2 * t) }); await new Promise(r => setTimeout(r, calm ? 3500 : 7600)) }
  if (flight === me) { flight = 0; glide(); was ? goHome(3000) : solid(false, true); say('') ; $('says').style.opacity = 0 }
}
let carded = $('note').hidden; new MutationObserver(() => { const h = $('note').hidden; if (h === carded) return; carded = h; if (home && !flight && map && Math.abs(map.getZoom() - home.zoom) < .05) goHome(400) }).observe($('note'), { attributeFilter: ['hidden'] })   // slide over when a panel opens or closes
addEventListener('keydown', stopFlight); $('map').addEventListener('pointerdown', stopFlight)
export { feature, mesh, merge }
