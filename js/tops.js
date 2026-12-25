// Custom Layers, the way Dave's has them: his own files, his other maps and real maps, see-through on top of the one he's drawing, so he can trace their lines. They're only for looking. Taps go through them, and no score counts them.
import { STATES, MORE, FIPS, maps, bits } from './model.js'
import { $, esc, num, dialog, say } from './ui.js'
import { icon } from './icons.js'
import * as sm from './statemap.js'
import * as dr from './draw.js'
import * as us from './national.js'
import { Plan, unrle, recut, edges } from './plan.js'
import { trace, shapeOf } from './shape.js'
import { hueOf } from './looks.js'
import { open as readFiles, fromJson, shelf, about } from './layerfile.js'
const INK = ['#7fe0ff', '#ffb347', '#ff7ad9', '#b6f36b', '#ffe14d', '#c9a7ff'], fresh = () => Math.random().toString(36).slice(2, 10), key = t => `${t.k}.${t.i}`, list = () => dr.M?.tops ?? [], PICK = '.geojson,.json,.zip,.kml,.kmz,.csv,.txt,.shp,.dbf,.prj,.cpg,.shx'
let hushed = false, wide = null, turn = 0, last = null, moving = null

// ---- shapes, from wherever a layer comes ----
// The names Dave's looks for come first, then others that states and the Census Bureau use
const NAMES = 'name name10 namelsad namelsad10 entry_name name20 namelsad20 label title district dist district_n district_no districtno distno distnum district_id cd119 cd118 cd116 cd sldust sldlst ward precinct id geoid20 geoid'.split(' ')
export const labelOf = fields => { const low = new Map(fields.map(f => [f.toLowerCase(), f])); for (const k of NAMES) if (low.has(k)) return low.get(k); return fields.find(f => /^(dist|cd|sld|ward|prec|county|town)/i.test(f)) ?? '' }
const PAINT = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|[a-z]{3,20}|(rgb|hsl)a?\([\d\s.,%/a-z-]+\))$/i, ink = v => typeof v === 'string' && PAINT.test(v.trim()) && CSS.supports('color', v.trim()) ? v.trim() : undefined, part = v => v === undefined || v === null || v === '' || !Number.isFinite(+v) ? undefined : Math.max(0, Math.min(1, +v > 1 ? +v / 100 : +v))
// Every border once, however many shapes share it, so a see-through line never doubles up
function borders(rings) {
  const no = new Map(), done = new Set(), out = [], id = ([x, y]) => { const k = Math.round((x + 200) * 1e5) * 2e7 + Math.round((y + 100) * 1e5); let n = no.get(k); if (n === undefined) no.set(k, n = no.size); return n }
  for (const r of rings) { let run = null, a = id(r[0]); for (let i = 1; i < r.length; i++) { const b = id(r[i]); if (a !== b) { const k = a < b ? a * 67108864 + b : b * 67108864 + a; if (done.has(k)) run = null; else { done.add(k); if (run) run.push(r[i]); else out.push(run = [r[i - 1], r[i]]) } } a = b } } return out
}
const polys = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates
// Where a shape's label goes: well inside it, and on this side of the state line when it crosses
function middle(g, L, quick) {
  const p = quick ? null : sm.spot(g), here = q => L.find(q[0], q[1]) >= 0; if (p && here(p)) return p; const [x0, y0, x1, y1] = about({ features: [{ geometry: g }] }).box, c = [(x0 + x1) / 2, (y0 + y1) / 2], inside = ([x, y]) => polys(g).some(r => { let hit = false; for (const l of r) for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) hit = !hit; return hit })
  if (quick && inside(c) && here(c)) return c; const all = L.inBox(x0, y0, x1, y1).map(i => L.at(i)).sort((a, b) => Math.hypot(a[0] - c[0], a[1] - c[1]) - Math.hypot(b[0] - c[0], b[1] - c[1])); return all.find(inside) ?? null
}
export function dress(geo, field, L) {   // what the map draws: filled shapes, lines, landmarks, and one label for each shape
  const out = [], put = (k, geometry, p) => out.push({ type: 'Feature', properties: { k, ...p }, geometry }), f = geo.features.filter(x => !x.edge), shapes = f.filter(x => /Polygon/.test(x.geometry.type)), rings = [], names = shapes.map(x => String(x.properties?.[field] ?? '')), few = shapes.length <= 250, quick = shapes.length > 1200, used = names.every(n => /^0*[1-9]\d{0,2}$/.test(n)) && new Set(names).size === names.length
  shapes.forEach((x, i) => {
    const q = Object.fromEntries(Object.entries(x.properties ?? {}).map(([k, v]) => [k.toLowerCase().replace(/[^a-z]/g, ''), v])), c = ink(q.fillcolor ?? q.color ?? q.fill), lc = ink(q.linecolor ?? q.stroke), o = part(q.fillopacity ?? q.opacity), l = part(q.lineopacity ?? q.strokeopacity ?? q.opacity), n = names[i].replace(/^0+(?=\d{1,2}$)/, '')
    put('f', x.geometry, { ...(c ? { c } : few ? { c: hueOf(used ? +names[i] : i + 1) } : {}), ...(o === undefined ? {} : { o }) }); if (lc) for (const p of polys(x.geometry)) put('l', { type: 'MultiLineString', coordinates: p }, { lc, ...(l === undefined ? {} : { q: l }) }); else for (const p of polys(x.geometry)) for (const r of p) if (r.length > 1) rings.push(r)
    const at = n && middle(x.geometry, L, quick); if (at) put('t', { type: 'Point', coordinates: at }, { n, z: -sm.size(x.geometry) })
  })
  const edge = geo.features.filter(x => x.edge); if (edge.length) for (const x of edge) put('l', x.geometry, {}); else if (rings.length) put('l', { type: 'MultiLineString', coordinates: borders(rings) }, {})
  for (const x of f) if (!/Polygon/.test(x.geometry.type)) {
    const q = Object.fromEntries(Object.entries(x.properties ?? {}).map(([k, v]) => [k.toLowerCase().replace(/[^a-z]/g, ''), v])), n = String(x.properties?.[field] ?? ''), c = ink(q.color ?? q.markercolor), lc = ink(q.linecolor ?? q.stroke ?? q.color), l = part(q.lineopacity ?? q.strokeopacity ?? q.opacity)
    if (/Point/.test(x.geometry.type)) put('p', x.geometry, { n, ...(c ? { c } : {}) }); else { put('l', x.geometry, { ...(lc ? { lc } : {}), ...(l === undefined ? {} : { q: l }) }); const a = x.geometry.type === 'LineString' ? x.geometry.coordinates : x.geometry.coordinates.reduce((p, r) => r.length > p.length ? r : p); if (n) put('t', { type: 'Point', coordinates: a[a.length >> 1] }, { n, z: 0 }) }
  } return { type: 'FeatureCollection', features: out }
}
// A drawn map as shapes: each district filled, and the lines between them. Split precincts come in piece by piece
function shapesOf(p, name, hue) {
  const { L } = p, t = trace(L.t, u => p.mark[u] ? p.n : p.d[u] - 1, p.n + 1), out = Array.from({ length: p.n + 1 }, (_, k) => k ? shapeOf(t, k - 1) : []); for (const o of p.split.values()) { const s = trace(o.t, b => o.d[b] - 1, p.n); for (const k of new Set(o.d)) if (k) out[k].push(...shapeOf(s, k - 1)) }
  return { type: 'FeatureCollection', features: [...out.flatMap((coordinates, k) => coordinates.length ? [{ type: 'Feature', properties: { name: String(name(k)), color: hue(k) }, geometry: { type: 'MultiPolygon', coordinates } }] : []), { type: 'Feature', edge: 1, properties: {}, geometry: edges(p).geometry }] }
}
async function planned(L, n, a, b) { const p = new Plan(L, n, a, null, dr.straight()); if (b) await recut(p, b).catch(() => { for (const u of [...p.split.keys()]) p.close(u) }); return p }
const paintOf = m => k => /^#[0-9a-f]{6}$/i.test(m?.colors?.[k]) ? m.colors[k] : hueOf(k)
const got = new Map()   // shapes already worked out, for the state that's open
async function fetchOne(t) {   // { geo, name }, or nothing if it's gone
  const { L } = dr
  if (t.k === 'f') { const m = await shelf.meta(t.i), geo = m && await shelf.geo(t.i); return geo ? { geo, name: m.name, fields: m.fields } : null }
  if (t.k === 'y') { const g = await us.lines(L.st, (+t.i - 1786) / 2); return g ? { geo: { type: 'FeatureCollection', features: g.features.map(f => ({ type: 'Feature', properties: { name: String(f.properties.d || 1) }, geometry: f.geometry })) }, name: `Lines used in ${t.i}` } : null }
  if (t.k === 'o') { const o = dr.officials(L.u).find(x => x[0] === t.i); if (!o) return null; const x = await dr.official(t.i), a = unrle(x?.a ?? L.u.maps[t.i]), l = L.u.maps[t.i + 'Names']; return { geo: shapesOf(await planned(L, Math.max(...a), a, x?.b), k => l?.[k - 1] ?? k, hueOf), name: o[1] } }
  const m = await maps.one(t.i), old = 'topg|m-' + t.i; if (!m || m.st !== L.st) { const x = await bits.get(old); return x ? { geo: x.geo, name: x.name, gone: true } : null }
  const geo = shapesOf(await planned(L, m.n, unrle(m.a), m.b), k => m.names?.[k] ?? k, paintOf(m)); bits.put(old, { geo, name: m.name }).catch(() => 0); return { geo, name: m.name }   // kept, in case that map is deleted later
}
async function ready(t) {
  const k = `${dr.L.st}|${key(t)}`, now = t.k === 'm' ? (await maps.one(t.i).catch(() => null))?.updated ?? 0 : 0; let x = got.get(k); if (!x || x.now !== now) { x = await fetchOne(t); if (!x) return null; x.now = now; if (got.size > 24) got.clear(); got.set(k, x) }   // one of his maps is looked at again whenever it has changed
  x.info ??= about(x.geo); x.info.fields = x.fields ?? x.info.fields; const f = t.b !== undefined && x.info.fields.includes(t.b) ? t.b : labelOf(x.info.fields); if (x.field !== f || !x.shown) { x.field = f; x.shown = dress(x.geo, f, dr.L) } return x
}

// ---- on the map ----
export async function draw() {
  const M = dr.M, me = ++turn; if (!M || !dr.P) return; if (last !== M.id) { last = M.id; hushed = false }
  if (M.over) { const { name, geo } = M.over, id = 'old-' + M.id; delete M.over; (M.tops ??= []).push(setup('f', id, name || 'Layer', { on: 'l', w: 2 })); moving = shelf.put({ id, st: M.st, name: name || 'Layer', geo }).catch(() => 0).then(() => { moving = null; dr.soon() }) } if (moving) await moving   // from before there could be more than one
  const l = list(), x = hushed ? [] : await Promise.all(l.map(t => ready(t).catch(() => null))); if (me !== turn || dr.M !== M || !dr.P) return
  for (const [i, t] of l.entries()) if (x[i] && t.k !== 'f' && x[i].name !== t.n && !x[i].gone) t.n = x[i].name
  sm.tops(hushed ? [] : l.flatMap((t, i) => x[i] ? [{ ...t, id: key(t), geo: x[i].shown }] : []))
}
const setup = (k, i, n, more) => ({ k, i, n: n.slice(0, 60), on: k === 'o' || k === 'y' ? 'lt' : 'lftp', c: INK.find(c => !list().some(t => t.c === c)) ?? INK[list().length % INK.length], w: 2.5, d: 0, s: 100, f: 25, own: 1, ...more })
const changed = (again = true) => { dr.soon(); const p = draw(); if (again) p.then(panel) ; return p }
export async function add(k, i, n) {
  const M = dr.M, l = M.tops ??= []; if (l.some(t => t.k === k && t.i === i)) return; if (l.length >= 12) return say('Twelve layers is the most one map can hold')
  l.unshift(setup(k, i, n)); hushed = false; await changed(); const x = got.get(`${dr.L.st}|${k}.${i}`); if (!x) { M.tops = list().filter(t => !(t.k === k && t.i === i)); changed(); return say('That layer didn\u2019t open. It may need the internet the first time') }
  if (k === 'f' && x.info.f > 250) { l.find(t => t.i === i).own = 0; changed() } if (l.length === 1) say('Trace over it. Your taps still paint your own map')
}
export function drop(k, i) { const M = dr.M; M.tops = list().filter(t => !(t.k === k && t.i === i)); if (!M.tops.length) delete M.tops; changed() }
export function hush(v = !hushed) { if (!list().length) return say('This map has no custom layers yet'); hushed = v; draw().then(panel); say(v ? 'Custom layers hidden' : 'Custom layers showing') }
// The same map saved from another tab, or a map he's tracing changed there
addEventListener('elsewhere', e => { const id = e.detail?.id; if (id && dr.P && list().some(t => t.k === 'm' && t.i === id)) draw() })

// ---- the panel on the left ----
const SHOW = [['l', 'Lines'], ['f', 'Fill'], ['t', 'Labels'], ['p', 'Landmarks']], has = (x, c) => !x || (c === 'l' ? x.f || x.l : c === 'f' ? x.f : c === 't' ? (x.f || x.l) && (x.fields.length > 0) : x.p) > 0
export function panel() {
  if (dr.tabNow() !== 'tops' || !dr.M) return; const l = list(), box = $('left').querySelector('.tops'), top = box?.parentElement.scrollTop ?? 0, at = document.activeElement?.closest?.('.tops') ? document.activeElement.dataset : null
  dr.panel(`<div class="tops"><div class="tw"><button class="go1" data-a="file">Open a File\u2026</button></div><div class="tw"><button data-a="add">${l.length ? 'Add or Remove\u2026' : 'Choose a Map\u2026'}</button>${l.length ? `<button data-a="hush" aria-pressed="${hushed}" title="Hide or show every layer (O)">${hushed ? 'Show All' : 'Hide All'}</button>` : ''}</div>${l.length ? l.map((t, i) => { const x = got.get(`${dr.L.st}|${key(t)}`)?.info, o = wide === key(t); return `<section class="tl${hushed ? ' off' : ''}" data-i="${i}"><div class="th"><i style="background:${t.c}"></i><b title="${esc(t.n)}">${esc(t.n)}</b><button data-a="more" aria-expanded="${o}" aria-label="Colors and more for ${esc(t.n)}" title="Colors and more">${icon(o ? 'up' : 'down')}</button></div><div class="tg" role="group" aria-label="Show for ${esc(t.n)}">${SHOW.map(([c, n]) => `<button data-on="${c}" aria-pressed="${t.on.includes(c) && has(x, c)}" ${has(x, c) ? '' : 'disabled'}>${n}</button>`).join('')}</div>${o ? more(t, i, x, l.length) : ''}</section>` }).join('') : '<p>Lay another map over this one, see-through, and trace its lines.</p><p>Open a file from Dave\u2019s, or drop it on the map. Or choose one of your own maps, or a real one.</p><p>Layers are only for looking. They never change your districts or your scores.</p>'}</div>`)
  const b = $('left').querySelector('.tops'); b.parentElement.scrollTop = top; b.onclick = click; b.oninput = slide; b.onchange = set; if (at?.a) b.querySelector(at.a === 'more' && wide ? `[data-i="${list().findIndex(t => key(t) === wide)}"] [data-a=more]` : `[data-a=${at.a}]`)?.focus({ preventScroll: true })
}
const more = (t, i, x, n) => {
  const pick = (k, name, l, v) => `<label>${name}<select data-s="${k}">${l.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`, run = (k, name, a, b, step) => `<label>${name}<input type="range" data-s="${k}" min="${a}" max="${b}" step="${step}" value="${t[k]}"></label>`, f = got.get(`${dr.L.st}|${key(t)}`)
  return `<div class="tm"><label class="c">Line color<input type="color" data-s="c" value="${t.c}"></label>${run('w', 'Line width', 1, 10, .5)}${pick('d', 'Line style', [[0, 'Solid'], [1, 'Dashed'], [2, 'Dotted']], t.d)}${run('s', 'Line strength', 10, 100, 1)}${has(x, 'f') ? `${run('f', 'Fill strength', 5, 100, 1)}${pick('own', 'Fill color', [[1, 'Each district\u2019s own'], [0, 'Same as the line']], t.own)}` : ''}${t.k === 'f' && x?.fields.length > 1 ? pick('b', 'Labels come from', x.fields.map(k => [k, k]), f?.field) : ''}<div class="tb"><button data-a="zoom">Zoom to It</button>${n > 1 ? `<button data-a="up" ${i ? '' : 'disabled'}>Move Up</button><button data-a="down" ${i < n - 1 ? '' : 'disabled'}>Move Down</button>` : ''}${t.k === 'f' ? '<button data-a="name">Rename\u2026</button>' : ''}<button data-a="drop">Remove</button></div></div>`
}
const of = e => { const i = +e.target.closest('[data-i]')?.dataset.i; return [list()[i], i] }
function click(e) {
  e.stopPropagation(); const b = e.target.closest('button'), [t, i] = of(e), l = list(); if (!b) return; const { a, on } = b.dataset
  if (on) { t.on = t.on.includes(on) ? t.on.replace(on, '') : [...'lftp'].filter(c => c === on || t.on.includes(c)).join(''); const was = hushed; hushed = false; b.setAttribute('aria-pressed', t.on.includes(on)); changed(was) } else if (a === 'add') choose(); else if (a === 'file') pick(); else if (a === 'hush') hush(); else if (a === 'more') { wide = wide === key(t) ? null : key(t); panel() } else if (a === 'drop') drop(t.k, t.i)
  else if (a === 'up' || a === 'down') { const j = i + (a === 'up' ? -1 : 1); [l[i], l[j]] = [l[j], l[i]]; changed() } else if (a === 'zoom') { const q = got.get(`${dr.L.st}|${key(t)}`)?.info.box; if (q) sm.map.fitBounds([[q[0], q[1]], [q[2], q[3]]], { padding: 40, bearing: sm.map.getBearing(), pitch: sm.map.getPitch(), duration: 700, maxZoom: 15 }) } else if (a === 'name') rename(t)
}
function slide(e) { e.stopPropagation(); const k = e.target.dataset.s, [t, i] = of(e); if (!t || !/^(c|w|s|f)$/.test(k)) return; t[k] = k === 'c' ? e.target.value : +e.target.value; if (k === 'c') $('left').querySelector(`[data-i="${i}"] .th i`).style.background = t.c; draw() }
function set(e) { e.stopPropagation(); const k = e.target.dataset.s, [t] = of(e); if (!t || !k) return; t[k] = k === 'c' || k === 'b' ? e.target.value : +e.target.value; if (k === 'own' && !t.on.includes('f')) t.on = [...'lftp'].filter(c => c === 'f' || t.on.includes(c)).join(''); changed(/^(b|own)$/.test(k)) }
function rename(t, done) { const d = dialog(`<h2>Rename this layer</h2><label>Name<input id="v" maxlength="60" value="${esc(t.n)}"></label><div class="row"><button class="go1" id="k">Save</button><button data-x>Cancel</button></div>`), go = async () => { const v = d.querySelector('#v').value.trim(); d.close(); if (!v) return; t.n = v; await shelf.change(t.i, { name: v }).catch(() => 0); changed() }; d.querySelector('#k').onclick = go; d.querySelector('#v').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go() } }; d.querySelector('#v').select() }

// ---- choosing layers ----
const when = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }), on = (k, i) => list().some(t => t.k === k && t.i === i)
export async function choose() {
  const { L, M } = dr, st = L.st, every = await maps.all().catch(() => []); await sweep(every).catch(() => 0); const mine = every.filter(m => m.st === st && m.id !== M.id && (!m.ch || m.medal)), kept = (await shelf.all(st).catch(() => [])).filter(m => !m.gone || on('f', m.id)), real = dr.officials(L.u), years = [...Array(25)].map((_, i) => 2024 - 2 * i).filter(y => y >= 1976), old = list().filter(t => t.k === 'y')
  const row = (k, i, n, s, del) => `<div class="layrow"><label class="tick"><input type="checkbox" data-k="${k}" value="${esc(i)}" data-n="${esc(n)}" ${on(k, i) ? 'checked' : ''}><span>${esc(n)}${s ? `<small>${esc(s)}</small>` : ''}</span></label>${del ? `<button data-del="${esc(i)}" aria-label="Delete ${esc(n)}" title="Delete">${icon('trash')}</button>` : ''}</div>`, many = (n, w) => `${num(n)} ${n === 1 ? w : w + 's'}`, what = m => [m.f && many(m.f, 'shape'), m.l && many(m.l, 'line'), m.p && many(m.p, 'landmark')].filter(Boolean).join(', ')
  const d = dialog(`<h2>Custom Layers</h2><p>Tick what should show on top of \u201C${esc(M.name)}.\u201D</p><div class="row" style="margin-top:0"><button class="go1" id="tf">Open a File\u2026</button></div><p class="dim">From Dave\u2019s: open the map there, choose Export, then District Shapes. Precinct and block assignments, zipped shapefiles, GeoJSON and KML work too.</p>${kept.length ? `<h3>Saved layers in ${STATES[st]}</h3>${kept.map(m => row('f', m.id, m.name, [what(m), when(m.at), m.note].filter(Boolean).join('. '), true)).join('')}` : ''}${mine.length ? `<h3>Your maps</h3>${mine.map(m => row('m', m.id, m.name, `${many(m.n, 'district')}, ${when(m.updated)}`)).join('')}` : ''}<h3>Real maps</h3>${real.map(([k, n]) => row('o', k, n)).join('')}${old.map(t => row('y', t.i, `Lines used in ${t.i}`)).join('')}${MORE[st] ? '' : `<label class="layyear">Older House lines<select id="ty"><option value="">Choose a year\u2026</option>${years.filter(y => !on('y', String(y))).map(y => `<option>${y}</option>`).join('')}</select></label>`}<div class="row"><button class="go1" data-x>Done</button></div>`)
  const stop = () => { d.onchange = null; dr.turnTo('tops') }; d.addEventListener('close', stop, { once: true })
  d.querySelector('#tf').onclick = () => pick(() => choose(), () => { d.removeEventListener('close', stop); d.onchange = null })
  d.onchange = async e => { const t = e.target; if (t.id === 'ty') { if (t.value) { await add('y', t.value, `Lines used in ${t.value}`); d.removeEventListener('close', stop); choose() } return } if (!t.dataset.k) return; if (t.checked) { t.disabled = true; await add(t.dataset.k, t.value, t.dataset.n); t.disabled = false; t.checked = on(t.dataset.k, t.value) } else drop(t.dataset.k, t.value) }
  for (const b of d.querySelectorAll('[data-del]')) b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete?'; return } await remove(b.dataset.del); d.removeEventListener('close', stop); choose() }
}
// Layers he deleted stay until no map shows them, and so do copies of maps that are gone
async function sweep(all) { const used = new Set([...list(), ...all.flatMap(m => m.tops ?? [])].map(t => key(t))); for (const m of await shelf.all()) if (m.gone && !used.has('f.' + m.id)) await shelf.del(m.id); for (const k of await bits.keys('topg|m-')) if (!used.has('m.' + k.slice(7))) await bits.del(k) }
// Deleting takes it off this map and out of the list. Another map that shows it keeps it, as on Dave's
async function remove(id) { const all = await maps.all().catch(() => []), used = all.some(m => m.id !== dr.M.id && (m.tops ?? []).some(t => t.k === 'f' && t.i === id)); if (on('f', id)) drop('f', id); got.delete(`${dr.L.st}|f.${id}`); used ? await shelf.change(id, { gone: 1 }) : await shelf.del(id) }
export function pick(back, first) { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = PICK; i.onchange = () => { if (i.files.length) { first?.(); take([...i.files], back) } }; i.click() }
const sorry = (e, back) => { const d = dialog(`<h2>That file didn\u2019t open</h2><p>${esc(e.message)}</p><p class="dim">In Dave\u2019s, open the map, choose Export, then District Shapes. That file opens here.</p><div class="row"><button id="tb">Try Another File\u2026</button><button data-x>Close</button></div>`); d.querySelector('#tb').onclick = () => { d.close(); pick(back) } }
// Reads what he picked, asks what to call it, and lays it on the map
export async function take(files, back) {
  const { L } = dr; let l; say('Opening it', true)
  try { l = await layersIn(files); if (dr.L !== L) return; say('Ready') } catch (e) { say(''); return sorry(e, back) }
  const d = dialog(`<form method="dialog"><h2>${l.length > 1 ? `Add ${l.length} layers` : 'Add this layer'}</h2>${l.map((x, i) => `<label>${l.length > 1 ? `Layer ${i + 1}` : 'Name'}<input data-n="${i}" maxlength="60" value="${esc(x.name)}" autocomplete="off"></label>`).join('')}<label>Notes, if you like<input id="ta" maxlength="400" autocomplete="off"></label>${l.some(x => x.left) ? `<p class="dim">Shapes outside ${STATES[L.st]} were left out.</p>` : ''}<div class="row"><button class="go1" value="ok">Add</button><button value="no">Cancel</button></div></form>`); d.querySelector('input').select()
  d.addEventListener('close', async () => {
    const ok = d.returnValue === 'ok', note = d.querySelector('#ta')?.value.trim(), names = l.map((x, i) => d.querySelector(`[data-n="${i}"]`)?.value.trim() || x.name); d.returnValue = ''; if (!ok) return back?.()
    try { for (const [i, x] of [...l.entries()].reverse()) { const id = fresh(); await shelf.put({ id, st: L.st, name: names[i], ...(note ? { note } : {}), geo: x.geo }); await add('f', id, names[i]) } dr.turnTo('tops') } catch { dialog('<h2>There\u2019s no room for that layer</h2><p>This browser won\u2019t save any more. Free some space on this computer, or delete layers you don\u2019t need.</p><div class="row"><button data-x>OK</button></div>') }
  }, { once: true })
}
function nearby() {   // is a shape's box anywhere near this state?
  const { L } = dr, b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < L.n; i++) { const [x, y] = L.at(i); if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y } return f => { const q = about({ features: [f] }).box; return L.st === 'AK' || q[2] > b[0] - .15 && q[0] < b[2] + .15 && q[3] > b[1] - .15 && q[1] < b[3] + .15 }
}
// Could this file go over the map that's open? Shapes have to be near it, and a table has to have its precincts
export function fits(text, j) { try { return j ? !!fromJson(j)?.features.some(nearby()) : FIPS[/^"?(\d\d)\d{3}[\w./-]{4,10}"?[,|\t]/m.exec(text)?.[1]] === dr.L.st } catch { return false } }
async function layersIn(files) {   // each layer in what he picked, cut down to this state
  const { L } = dr, got1 = await readFiles(files), out = [], close = nearby(), near = f => close(f) && (!/Polygon/.test(f.geometry.type) || L.st === 'AK' || !!middle(f.geometry, L)); if (!got1.length) throw Error('There are no shapes in it.')
  for (const x of got1) {
    if (x.json) throw Error('It isn\u2019t a kind of map file WarPig knows.')
    if (x.text !== undefined) { const m = await dr.read(x.text, null, x.name); if (m.st !== L.st) throw Error(`It\u2019s for ${STATES[m.st]}, and you\u2019re drawing ${STATES[L.st]}.`); out.push({ name: x.name, geo: shapesOf(await planned(L, m.n, unrle(m.a), m.b), k => m.names?.[k] ?? k, hueOf) }); continue }
    if (!x.geo.features.length) continue; const keep = x.geo.features.filter(near); if (!keep.length) throw Error(`Nothing in it is in ${STATES[L.st]}, the state you\u2019re drawing.`); out.push({ name: x.name, geo: { type: 'FeatureCollection', features: keep }, left: keep.length < x.geo.features.length })
  }
  if (!out.length) throw Error('There are no shapes in it.'); return out
}
// A file dropped on the map while he's drawing could be meant either way
export function offer(files, name, open) {
  if (dr.tabNow() === 'tops') return take(files)   // he has the layers in front of him, so there's no need to ask
  const d = dialog(`<h2>${esc(name)}</h2><div class="laytwo"><button class="go1" id="t1"><b>Trace Over It</b><small>See-through, on top of \u201C${esc(dr.M.name)}\u201D</small></button><button id="t2"><b>Open as a New Map</b><small>\u201C${esc(dr.M.name)}\u201D is saved first</small></button></div><div class="row"><button data-x>Cancel</button></div>`)
  d.querySelector('#t1').onclick = () => { d.close(); take(files) }; d.querySelector('#t2').onclick = () => { d.close(); open() }
}
