// Drawing districts, arranged like Dave's Redistricting: map bar, district list, colors, layers, and the five views.
import { S, STATES, MORE, duo, FIPS, SHADE, TOSS, shade, lead, maps, versions, keep, load, congress, bits, tidyLook, tidy as checked } from './model.js'
// dialogs and layers that aren't needed on every visit
export const kit = f => async (...a) => (await import('./kit.js'))[f](...a)
const over = f => async (...a) => (await import('./tops.js'))[f](...a)   // Custom Layers
import { $, esc, num, pct, signed, dialog, save, say, note, open, shut, enter, menuOpen, chip, word } from './ui.js'
import * as sm from './statemap.js'
import { land, Plan, unrle, rle, recut, edges, plain, shares, voteName, voteSaid, howReal, newest, votesOf, hasVote, recent, late, aside, inOrder, pviText, gap, Score } from './plan.js'
import { CREDIT, ROW, unlock } from './hub.js'
import { blocks, numbers, whole } from './blocks.js'
import { trace, shapeOf, boxOf, locator } from './shape.js'
import { LEVELS, hint } from './counts.js'
import { key as keyBox, card, uncard, ring as ring1, votes } from './lean.js'
import { WAYS, GROUPS, BASES, NEEDS, way, sums, colorOf, fetchMore } from './shade.js'
import { flow } from './rules.js'
import * as side from './side.js'
import { LOOK, hueOf, inkOn, leanTone, light } from './looks.js'
import * as us from './national.js'
import { icon } from './icons.js'
import { info, brief, see, forget, watching, pieceOf, pviOf, ground } from './details.js'
import { paint as repaint, startDraw, leaveDraw, copy, setLines, prefs } from './app.js'
export let L, P, M, real                       // the state, the plan, the saved record, today's real map
let frozen = false, kept = false, tool = 'paint', level = 'precinct', brush = 1, into = 1, stroke = null, last, boxAt, undoS = [], redoS = [], tab = 'districts', view = 'map', hoverId = -1
const FIRST = { color: 'map', units: 'none', place: 'p', group: 'black', base: 'vap', from: null, label: 'name', fine: 1, county: 1, city: 0 }, show = { ...FIRST, dots: 0 }
const LEVEL = { congress: 'Congress', upper: 'State Senate', lower: 'State House', other: 'Other' }, OWN = { DC: { upper: 'Wards' }, PR: { upper: 'Senate', lower: 'House of Representatives' }, NE: { upper: 'Legislature' } }, kindOf = (st, k) => OWN[st]?.[k] ?? LEVEL[k]
export const hue = k => (/^#[0-9a-f]{6}$/i.test(M?.colors?.[k]) ? M.colors[k] : null) ?? hueOf(k)
addEventListener('look', () => { if (P) { color(); refresh() } })
const maxOf = r => { let m = 0; for (let i = 1; i < r.length; i += 2) m = Math.max(m, r[i]); return m }
const SEATS = Object.fromEntries('AL7 AK1 AZ9 AR4 CA52 CO8 CT5 DE1 FL28 GA14 HI2 ID2 IL17 IN9 IA4 KS4 KY6 LA6 ME2 MD8 MA9 MI13 MN8 MS4 MO8 MT2 NE3 NV4 NH2 NJ12 NM3 NY26 NC14 ND1 OH15 OK5 OR6 PA17 RI2 SC7 SD1 DC1 PR1 TN9 TX38 UT4 VT1 VA11 WA10 WV2 WI8 WY1'.split(' ').map(s => [s.slice(0, 2), +s.slice(2)]))
export { SEATS }
export const officials = u => [['c2026', 'Today\u2019s map (new for 2026)', 'congress'], ['c2021', 'Today\u2019s map (2021 court map)', 'congress'], ['c2024', u.maps.c2026 && u.st !== 'MO' ? 'Map used in 2024' : 'Today\u2019s map', 'congress'], ['c2016', '2016 court map', 'congress'], ['c2012', '2012 map', 'congress'], ['upper', `${kindOf(u.st, 'upper')}, current`, 'upper'], ['lower', `${kindOf(u.st, 'lower')}, current`, 'lower']].filter(([k]) => u.maps[k] && !(k === 'c2026' && u.st === 'MO'))
export const title = k => k ? String(M?.names?.[k] ?? k) : 'no district'

// ---- opening a map ----
let opening = 0   // only the newest goes on, and only while he stays in that state
export async function start(st, o = {}) {
  const make = async (m, from, fresh) => { const me = ++opening; aheads++; hurry(1); try { if (S.draw) await (wait ? store() : busy); await begin(await land(st), m, { ...o, from, fresh }, () => me === opening && S.st === st) } finally { hurry(-1) } }
  if (o.map) return make(o.map, savedKey(o.map))
  const l = await land(st); if (S.st !== st) return; L = l
  if (o.quick) return make(record(o.name ?? 'My map', st, 'congress', SEATS[st], o.quick))
  const off = officials(L.u), first = SEATS[st] > 1 ? 'congress' : L.u.maps.upper ? 'upper' : 'other'
  const mm = await import('./mymaps.js'), tpls = await mm.all()
  return new Promise(done => {
    const d = dialog(`<h2>Draw ${STATES[st]}</h2><label>Kind of map<select id="lv">${Object.entries(LEVEL).filter(([k]) => k === 'other' || (k === 'congress' ? SEATS[st] > 1 : L.u.maps[k])).map(([k]) => `<option value="${k}" ${k === first ? 'selected' : ''}>${kindOf(st, k)}</option>`).join('')}</select></label><label>Start from<select id="fr"></select></label><label id="nl" hidden>How many districts?<input id="nn" type="number" min="2" max="250" value="7"></label><label>Name<input id="nm" maxlength="60" value="My ${STATES[st]} map"></label>${tpls.length ? `<label>Template<select id="tp"><option value="">None</option>${tpls.map(t => `<option value="${t.id}" ${t.id === S.set.tpl ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>` : ''}${MORE[st] ? `<p class="dim">${st === 'DC' ? 'The District has eight wards, and each one elects a member of its council.' : 'Each Senate district elects two senators and holds five House districts. Eleven more of each are chosen by the whole island.'}</p>` : SEATS[st] === 1 ? `<p class="dim">${STATES[st]} has one House seat, so there are no congressional lines to draw.</p>` : ''}<div class="row"><button class="go1" id="ok">Start</button><button id="fl">Open a File</button><button data-x>Cancel</button></div>`)
    const q = s => d.querySelector(s); if (o.level && q(`#lv [value=${o.level}]`)) q('#lv').value = o.level; const fill = () => { const lv = q('#lv').value; q('#nl').hidden = lv !== 'other'; q('#fr').innerHTML = off.filter(x => x[2] === lv).map(([k, n]) => `<option value="${k}">${n}</option>`).join('') + '<option value="blank">A blank map</option>' + (lv === 'congress' ? [...Array(24)].map((_, i) => 2022 - 2 * i).filter(y => y >= 1976).map(y => `<option value="y${y}">Lines used in ${y}</option>`).join('') : '') }
    const likely = () => { const k = q('#fr').value, lv = q('#lv').value, on = () => d.open && !S.draw && S.st === st && q('#fr')?.value === k && q('#lv').value === lv; if (k === 'blank' && lv !== 'other') blankPlan(L, lv); if (L.u.maps[k] || k === 'blank') ahead(st, on, k === 'blank' ? { blank: 1 } : { from: k }).catch(() => 0) }; fill(); likely(); q('#lv').onchange = () => { fill(); likely() }; q('#fr').onchange = likely; q('#fl').onclick = () => { d.close(); $('file').click() }
    q('#ok').onclick = async () => {
      const lv = q('#lv').value, from = q('#fr').value; let a, cut, seats, n = lv === 'congress' ? SEATS[st] : lv === 'other' ? Math.max(2, Math.min(250, +q('#nn').value || 7)) : maxOf(L.u.maps[lv])
      d.close(); if (from === 'blank') a = null; else if (from[0] === 'y') { a = await fromYear(+from.slice(1)); n = Math.max(...a) } else { const x = await official(from); a = unrle(x?.a ?? L.u.maps[from]); cut = x?.b; seats = x?.seats; if (from !== 'lower' && from !== 'upper') n = Math.max(...a) }
      const m = record(q('#nm').value.trim() || 'My map', st, lv, n, a); if (cut) m.b = cut; if (seats) m.seats = seats; if (L.u.maps[from + 'Names']) m.names = Object.fromEntries(L.u.maps[from + 'Names'].map((x, i) => [i + 1, x])); const tp = tpls.find(t => t.id === q('#tp')?.value); if (tp) { m.look = tp.look ?? {}; if (hasVote(L, tp.vote)) { m.vote = tp.vote; m.shift = tp.shift } mm.wearing(tp) } await make(m, from === 'blank' ? `${st}|blank|${lv}` : `${st}|${from}`, true); done()
    }; d.onclose = () => { d.onclose = null; if (!S.draw) done() }
  })
}
// Today's official maps, exact to the census block. Without them, whole precincts come close.
export const official = (k, st = L.st) => load(`data/official/${st}.json`).then(o => o[k], () => null)
// ---- a map made ready before he asks for it ----
// While he looks around a state, or is still choosing what to start from, the map he's most likely to open is worked out off to the side: its split precincts, its totals and its outlines. Opening it then only has to put it on the screen. Nothing here changes what's on screen, and if any of it fails, opening does the work itself
const staged = new Map(), idle = window.requestIdleCallback ?? (f => setTimeout(f, 30)); let rush = 0, wakes = new Set(), until = 0
const pause = () => rush ? 0 : new Promise(r => { const go = d => { if (!wakes.delete(go)) return; until = performance.now() + Math.max(8, Math.min(30, d?.timeRemaining?.() ?? 8)); r() }; wakes.add(go); idle(go, { timeout: 500 }) }), hurry = n => { rush += n; if (rush) for (const w of [...wakes]) w() }   // hurry: he has asked for it, so there's no more waiting for a quiet moment
const breathe = () => rush || performance.now() < until ? 0 : pause()   // carries on while the moment is quiet, and otherwise waits for the next one
const todayKey = u => u.maps.c2026 ? 'c2026' : u.maps.c2021 ? 'c2021' : 'c2024', levelOf = k => k === 'upper' || k === 'lower' ? k : 'congress', savedKey = m => m.id && m.updated ? `${m.id}@${m.updated}` : ''
function stage(id, l, make) {
  let s = staged.get(id); if (s?.L === l) { staged.delete(id); staged.set(id, s); return s.done } s = { L: l }; staged.set(id, s); if (staged.size > 5) staged.delete(staged.keys().next().value)
  return s.done = (async () => {
    await pause(); const x = await make(); if (!x) return null; const q = new Plan(l, x.n, x.a, x.seats, x.raw); if (x.vote && hasVote(l, x.vote)) q.vote = x.vote; q.shift = x.shift ?? 0
    if (x.b) await recut(q, x.b, null, breathe); await pause(); q.count(); await pause(); q.scores(); for (const o of q.split.values()) { cutOut(o); await breathe() } return s.plan = q
  })().catch(() => { if (staged.get(id) === s) staged.delete(id); return null })
}
const officialPlan = (l, k) => stage(`${l.st}|${k}`, l, async () => { const x = await official(k, l.st); if (!x?.a) return null; const a = unrle(x.a); return { n: Math.max(...a), a, b: x.b, seats: x.seats, raw: plain(l.st, levelOf(k)) } })
const blankPlan = (l, lv) => stage(`${l.st}|blank|${lv}`, l, async () => ({ n: lv === 'congress' ? SEATS[l.st] : maxOf(l.u.maps[lv]), a: new Uint16Array(l.n), raw: plain(l.st, lv) }))
export const savedPlan = async m => stage(savedKey(m), await land(m.st), async () => ({ n: m.n, a: unrle(m.a), b: m.b, seats: m.seats, raw: !m.ch && plain(m.st, m.level), vote: m.vote, shift: m.shift }))
// A working copy of one that's ready, or nothing. fits: what the map being opened needs it to be
async function adopt(l, id, fits) { const s = staged.get(id); if (!s || s.L !== l || !await s.done || !fits(s.plan)) return null; const q = s.plan.copy(); for (const [u, o] of q.split) { const w = cutShapes.get(s.plan.split.get(u)); if (w) cutShapes.set(o, { d: w.d, l: w.l.map(x => ({ ...x })) }) } return q }
// Called while a state is open and nothing is happening: today's map of it, and its precincts, already in their colors under the map he's looking at but perfectly clear
// m: one of his maps instead, or { from } another official one, or { blank: 1 }
let aheads = 0   // only the newest goes on, and none once he has started
export async function ahead(st, wanted, m) {
  const me = ++aheads, still = () => me === aheads && wanted()
  const l = await land(st), k = SEATS[st] > 1 ? todayKey(l.u) : l.u.maps.upper ? 'upper' : ''; await import('./mymaps.js'); if (!m && !k) return
  const q = m?.blank ? null : await (m && !m.from ? savedPlan(m) : officialPlan(l, m?.from ?? k)); if (!q && !m?.blank || !still()) return; const ink1 = d => !d ? BARE : /^#[0-9a-f]{6}$/i.test(m?.colors?.[d]) ? m.colors[d] : hueOf(d)
  sm.ground(st); for (let i = 0; i < l.n; i++) { sm.ink(i, !q ? BARE : q.mark[i] ? CLEAR : ink1(q.d[i])); if (i % 200 === 199) { await breathe(); if (!still()) return } } for (const o of q?.split.values() ?? []) { for (let b = 0; b < o.n; b++) sm.dye(o.first + b, ink1(o.d[b])); await breathe(); if (!still()) return }
  if (q?.split.size) { const f = []; for (const o of q.split.values()) for (const x of cutOut(o).l) { x.f ??= { type: 'Feature', id: ++serial, properties: { c: ink1(x.k) }, geometry: x.g }; f.push(x.f) } await pause(); if (!still()) return; sm.setChanged('pieces', f) } sm.ghosts(); await pause(); if (still() && q) sm.rehearse(q); await pause(); const all = around1(l); await pause(); if (still()) sm.land(all)
  fetchMore(l).catch(() => 0); if (q) await sm.stencil(P0(q, m), breathe, still)
}
const P0 = (q, m) => q.t.map((x, k) => String(m?.names?.[k] ?? k)).slice(1)   // the district numbers, or the names he gave them
const around1 = l => l.edge1 ??= { type: 'MultiPolygon', coordinates: outline(l) }   // the state's own outline, exact
const record = (name, st, lv, n, a, size = L?.n) => ({ id: Math.random().toString(36).slice(2, 9), name, st, level: lv, n, a: a ? rle(a) : [size, 0], names: {}, colors: {}, locked: [], created: Date.now(), updated: Date.now() })
async function fromYear(y) {   // each precinct goes to the district its middle falls in
  const g = await us.lines(L.st, congress(y)), f = g.features.map(x => ({ d: x.properties.d || 1, p: x.geometry.coordinates, b: x.geometry.coordinates.reduce((b, p) => p[0].reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], b), [1e9, 1e9, -1e9, -1e9]) }))
  const a = Array.from({ length: L.n }, (_, i) => { const [x, y] = L.at(i); return f.find(q => x >= q.b[0] && x <= q.b[2] && y >= q.b[1] && y <= q.b[3] && q.p.some(p => within(p, x, y)))?.d ?? 0 })
  return patch(a)
}
function patch(a) { for (let r = 0; r < 12 && a.includes(0); r++) { const b = a.slice(); a.forEach((v, i) => { if (!v) { const c = {}; for (const j of L.near[i]) if (a[j]) c[a[j]] = (c[a[j]] ?? 0) + 1; const k = Object.keys(c).sort((x, y) => c[y] - c[x])[0]; if (k) b[i] = +k } }); a = b } return a }
const within = (p, x, y) => { let hit = false; for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit }
export const straight = () => !M.ch && plain(L.st, M.level)
// How this map looks, saved with it. Only what differs from the usual look is kept
const OK = { color: v => ['map', 'only', 'none'].includes(v) || WAYS.some(w => w[0] === v), units: v => v === 'none' || WAYS.some(w => w[0] === v), place: v => 'pct'.includes(v), group: v => GROUPS.some(g => g[0] === v), base: v => BASES.some(b => b[0] === v), label: v => LABELS.some(l => l[0] === v), from: v => v === null || hasVote(L, v), fine: v => v === 0 || v === 1, county: v => v === 0 || v === 1, city: v => v === 0 || v === 1 }
export const looks = () => Object.fromEntries(Object.keys(FIRST).filter(k => show[k] !== FIRST[k]).map(k => [k, show[k]])), wearLook = o => Object.assign(show, FIRST, Object.fromEntries(Object.entries(tidyLook(o)).filter(([k, v]) => OK[k]?.(v))))
export async function relook() { if ([show.color, show.units].some(v => NEEDS.includes(v)) && !L.more) await fetchMore(L).catch(() => { wearLook({ ...looks(), color: 'map', units: 'none', place: 'p' }) }); layers(); color(); refresh(new Set()); if (tab === 'colors') colorsTab(); if (tab === 'layers') layersTab() }
// Everything the new map needs is fetched and worked out while the last one is still up. Then they trade places all at once, so whatever he does in between belongs to one or the other
async function begin(l, m, o, still) {
  const at = o.kept ? m.updated : o.fresh ? 0 : o.since ?? (await maps.one(m.id).catch(() => null))?.updated ?? 0, past = o.kept ? maps.steps(m.id, at).catch(() => null) : null
  let worn = m.ch ? {} : m.look; if (worn && [worn.color, worn.units].some(v => NEEDS.includes(v))) await fetchMore(l).catch(() => { worn = {} })
  const k = m.level === 'congress' ? todayKey(l.u) : m.level, r = l.u.maps[k], count = !m.ch && plain(l.st, m.level), raw = count && !!l.u.raw, same = q => q.n === m.n && q.raw === raw
  let q = o.from ? await adopt(l, o.from, same) : null, rest = null; if (!q) { q = new Plan(l, m.n, unrle(m.a), m.seats, count); rest = await reopen(q, m.b) }
  const x = await past; while (S.draw && still() && (stroke || wait)) { if (stroke) finish(); await store() } if (!still()) return
  if (S.draw) for (const f of onStop.splice(0)) f(); L = l; M = m; P = q; shelved = rest; kept = !!o.kept; since = at; real = null; if (worn) wearLook(worn); if (hasVote(L, M.vote)) P.vote = M.vote; P.shift = M.shift ?? 0
  S.draw = M; recall(x); base = snap(); rims.clear(); into = Math.min(into, M.n) || 1; cmp?.reset(); hovering = -1; forget(); step = {}; if (!hasVote(L, show.from)) show.from = null; view = 'map'; $('view').hidden = true; note(null); P.count()
  if (!sized) { sized = true; if (innerWidth > innerHeight * 1.1) { if (innerWidth < 900) tab = ''; if (innerWidth < 1100) fold(true) } }   // a small window starts with more map and fewer panels
  document.body.classList.add('draw'); $('side').scrollTop = 0; $('bar').hidden = false; $('left').hidden = !tab; document.body.classList.toggle('noleft', !tab)
  setLines(''); sm.names([]); for (const k of ['area', 'extra', 'other', 'pins', 'dots']) sm.set(k); sm.tops([]); show.dots = 0; sm.faint(false); sm.map.setFilter('flip', ['==', ['get', 'd'], -1])
  if (!wired) { wired = true; sm.map.on('moveend', () => scout()); sm.map.on('zoom', foresee); sm.map.on('movestart', () => { if (P) peek(-1) }) } const all = around1(L); sm.ground(L.st); sm.land(all); sm.edge('fine', show.fine); for (const k of ['units', 'pieces', 'blocks']) sm.see(k, true); sm.fills(false)
  hook(); bar(); sm.fit(all, L.st); brief(true); await repaint(); if (S.draw !== m) return; walls(); layers(); if (!wait) saved(1); if (tab && tab !== 'districts') turnTo(tab)
  const up = new Promise(r => requestAnimationFrame(() => setTimeout(r))).then(() => brief(false)); if (M.pins?.length) kit('marks')(); if (M.tops?.length || M.over) over('draw')().then(() => { if (tab === 'tops') over('panel')() }); const asked = S.set.asked ? null : ask().then(() => { if (!S.set.toured && !M.ch) chip('First time drawing here?', 'Show Me Around', async () => (await import('./tour.js')).tour('draw')) }); const goal = M.ch && (async () => { if (asked) await asked; await (o.attach ?? (await import('./play.js')).attach)() })(); if (r && maxOf(r) === M.n) compareWith(k, r, same, goal ? Promise.race([goal.catch(() => 0), new Promise(r => setTimeout(r, 2500))]) : up); await goal; if (S.draw === m) { if (o.kept) mark(); else if (o.keep) soon() }
}
function today(all) { if (!real) return; const q = real.plan; q.vote = P.vote; q.shift = P.shift; q.count(all); real.scores = q.scores() }   // today's map, counted by the same votes as this one
async function compareWith(k, r, same, up) {   // today's map, for comparing. Nothing on the first screen needs it, so it waits until that's up
  const me = M; await up; if (M !== me || !P) return; const exact = M.ch ? null : await adopt(L, `${L.st}|${k}`, same); await pause(); if (M !== me || !P) return
  real = { plan: exact ?? new Plan(L, M.n, unrle(r), null, straight()) }; today(); if (view === 'analyze') setView('analyze'); for (const f of onChange) f(false); if (!exact && !M.ch) sharpen(k)
}
async function sharpen(k) {   // today's map, for comparing, once its split precincts are in
  const me = M, x = await official(k); if (!x?.b || M !== me) return
  const q = new Plan(L, me.n, unrle(x.a), x.seats, straight()); try { await recut(q, x.b) } catch { return } if (M !== me || !P || !real) return; real = { plan: q }; today(); if (view === 'analyze') setView('analyze'); for (const f of onChange) f(false)
}
const outlines = new Map(), outline = (l = L) => { if (!outlines.has(l.st)) { const t = trace(l.t, () => 0, 1); outlines.set(l.st, shapeOf(t, 0).map(p => [p[0]])) } return outlines.get(l.st) }   // the state's edge
// Split precincts come back with the map. Their blocks have to be fetched first; if that fails, the map keeps them for next time.
let shelved = null, wired = false
async function reopen(q, b) {   // gives back whatever couldn't be fetched
  const l = Object.keys(b ?? {}); if (!l.length) return null; let slow = 0; const t0 = performance.now()
  try { await recut(q, b, (n, of) => { if (performance.now() - t0 > 700 && n > slow) { slow = n + 4; say(`Fetching the blocks along the lines, ${n} of ${of}`, true) } }); if (slow) say('Ready'); return null } catch { for (const u of l) q.close(+u); setTimeout(() => say(`${many(l.length)} split into blocks will show once you\u2019re online`), 1500); return b }
}
export const cuts = () => { const o = { ...shelved }; for (const x of P.split.values()) o[x.u] = rle(x.d); return Object.keys(o).length ? o : undefined }
export async function stop(all) { opening++; if (wait || all && !kept) await store(); else await busy; if (kept) await photo(); if (leaning()) unlean(); frozen = false; S.draw = null; P = null; document.body.classList.remove('draw'); $('bar').hidden = true; $('rail').hidden = true; $('left').hidden = true; $('view').hidden = true; note(null); box(); for (const k of ['other', 'extra', 'pieces', 'pins', 'dots']) sm.set(k); sm.tops([]); for (const k of ['units', 'pieces', 'blocks', 'city']) sm.see(k, false); for (const k of ['mesh', 'fine']) sm.edge(k, false); sm.see('county', true); sm.districts(null); sm.bare3(); sm.sink(false); wasDeep = false; show.dots = 0; sm.faint(false); sm.names([]); legend(null); hoverId = -1; uncard(); ring1(null, -1); $('mLean').setAttribute('aria-pressed', false); for (const f of onStop.splice(0)) f() }
export const onStop = [], onChange = new Set()
// a reload, or closing the lid, comes back to the same drawing
const mark = () => history.replaceState(history.state, '', '#d=' + M.id)
let wait, since = 0, base = null, busy = Promise.resolve(); const store = () => busy = busy.then(write, write)
async function write() {
  clearTimeout(wait); wait = 0; const me = M, plan = P; if (!me || !plan) return
  try {
    for (let turn = 0; turn < 5; turn++) {
      Object.assign(me, { a: rle(plan.d), b: cuts(), updated: Math.max(Date.now(), since + 1), vote: plan.vote, shift: plan.shift, ...(me.ch ? {} : { look: looks() }) }); const rec = JSON.parse(JSON.stringify(me)), step = steps(), newer = await maps.keep(rec, since, step)
      if (!newer) { since = rec.updated; known = step.now; if (M === me && P) { base = snap(rec); kept = true; mark() } if (!me.ch) { S.drew = { id: me.id, n: me.name, st: me.st, t: since }; keep() } saved(1); photoSoon(); versions.put(rec).catch(() => 0); dispatchEvent(new Event('stored')); return }
      if (M !== me || !P) return; await join(newer)
    }
  } catch { say('This browser won\u2019t save. Export a file to keep this map.') }
}
// The same drawing open in two tabs: each takes in what the other changed. Where both changed one precinct, this tab's change stays.
const META = ['name', 'names', 'colors', 'locked', 'lock', 'vote', 'shift', 'pins', 'tops', 'labels', 'about', 'look'], text = v => JSON.stringify(v) ?? ''
const snap = (m = { ...M, b: cuts() }) => ({ d: Uint16Array.from(P.d), b: Object.fromEntries(Object.entries(m.b ?? {}).map(([u, r]) => [u, r.join()])), x: Object.fromEntries(META.map(k => [k, text(m[k])])) })
async function join(o) {
  const t = checked(o), a = t && unrle(t.a); since = o.updated; if (!t || t.n !== M.n || a.length !== L.n || !base) return
  const mine = cuts() ?? {}, cut = {}, put1 = []; for (let u = 0; u < L.n; u++) { const was = base.b[u] ?? base.d[u], now = t.b?.[u]?.join() ?? a[u], ours = mine[u]?.join() ?? P.d[u]; if (now === was || ours !== was || now === ours) continue; t.b?.[u] ? cut[u] = t.b[u] : put1.push(u) }
  const tops = text(M.tops); for (const k of META) if (text(o[k]) !== base.x[k] && text(M[k]) === base.x[k]) o[k] === undefined ? delete M[k] : M[k] = o[k]
  for (const u of put1) { if (P.mark[u]) P.close(u); P.d[u] = a[u] } if (Object.keys(cut).length) await recut(P, cut).catch(() => 0); if (hasVote(L, M.vote)) P.vote = M.vote; P.shift = M.shift ?? 0; today()
  base = { d: Uint16Array.from(a), b: Object.fromEntries(Object.entries(t.b ?? {}).map(([u, r]) => [u, r.join()])), x: Object.fromEntries(META.map(k => [k, text(o[k])])) }; P.count(); refresh()
  repaint(); if (M.pins) kit('marks')(); if (text(M.tops) !== tops) over('draw')().then(() => { if (tab === 'tops') over('panel')() })
}
async function abreast() { const me = M; if (!P || stroke) return; if (wait) return store(); const o = await maps.one(me.id).catch(() => null); if (o && P && M === me && !wait && !stroke && o.updated !== since) { await join(o); say('Brought in the changes from your other tab') } }
addEventListener('elsewhere', e => { const { id, gone } = e.detail ?? {}; if (!P || M.id !== id) return; if (!gone) return abreast(); since = 0; known = new Set(); say('Your other tab deleted this drawing. Painting here saves it again') }); document.addEventListener('visibilitychange', () => { if (!document.hidden) abreast(); else if (wait) store() })
// Undo steps are kept with the map, so they're still there after a reload
let known = new Set(), seq = 0
const flat = s => { const a = new Uint32Array(s.size * 2); let i = 0; for (const [k, v] of s) { a[i++] = k; a[i++] = v } return a }
function steps() { let room = 3e5; const ok = new Set(); for (const s of [...undoS].reverse().concat([...redoS].reverse())) { room -= s.size; if (room < 0) break; s.n ??= ++seq; ok.add(s) } const n = l => l.filter(s => ok.has(s)).map(s => s.n), now = new Set([...ok].map(s => s.n)); return { undo: n(undoS), redo: n(redoS), add: [...ok].filter(s => !known.has(s.n)).map(s => [s.n, flat(s)]), cut: [...known].filter(k => !now.has(k)), now } }
function recall(x) { undoS = []; redoS = []; known = new Set(); seq = 0; if (!x) return; known = new Set(x.by.keys()); seq = Math.max(0, ...known); const back = n => { const a = x.by.get(n), s = new Map(); for (let i = 0; i < a.length; i += 2) s.set(a[i], a[i + 1]); s.n = n; return s }; undoS = x.undo.map(back); redoS = x.redo.map(back) }
// Takes on a saved look: from a template, or from another map
export async function dress(look, vote, shift) { if (vote && hasVote(L, vote) && !(M.ch && late(vote))) setVote(vote); if (Number.isFinite(shift) && shift !== P.shift) { P.shift = shift; today(); P.count() } wearLook(look ?? {}); sm.look(); await relook(); soon() }
// A small picture for My Maps, drawn from the districts themselves. At most one every twenty seconds, when nothing else is going on
let photoAt = -1e9
function photo() {
  if (!P || M.ch) return; photoAt = performance.now(); const W = 168, H = 112, b = [1e9, 1e9, -1e9, -1e9], me = M.id, d = P.d; for (const p of outline()) for (const [x, y] of p[0]) { if (x > 0) continue; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y }
  const c = Math.cos((b[1] + b[3]) / 2 * Math.PI / 180), z = Math.min((W - 8) / ((b[2] - b[0]) * c), (H - 8) / (b[3] - b[1])), X = x => W / 2 + (x - (b[0] + b[2]) / 2) * c * z, Y = y => H / 2 - (y - (b[1] + b[3]) / 2) * z, o = new OffscreenCanvas(W, H), g = o.getContext('2d'), t = trace(L.t, u => d[u], P.n + 1); g.lineWidth = .6; g.strokeStyle = '#1b1c22'; g.lineJoin = 'round'
  for (let k = 0; k <= P.n; k++) { g.fillStyle = k ? hue(k) : '#8c8d92'; g.beginPath(); for (const p of shapeOf(t, k)) for (const r of p) { let u = 1e9, v = 1e9, first = true; for (const [x, y] of r) { const a = X(x), b = Y(y); if (!first && Math.abs(a - u) + Math.abs(b - v) < .35) continue; first ? g.moveTo(a, b) : g.lineTo(a, b); first = false; u = a; v = b } g.closePath() } g.fill('evenodd'); g.stroke() }
  return o.convertToBlob({ type: 'image/webp', quality: .82 }).then(b => bits.put('pic|' + me, b)).catch(() => 0)
}
const later1 = window.requestIdleCallback ?? (f => setTimeout(f, 300)), photoSoon = () => { if (performance.now() - photoAt > 2e4) { photoAt = performance.now(); later1(() => photo()) } }
const saved = v => dispatchEvent(new CustomEvent('saved', { detail: v }))
export const soon = () => { saved(0); clearTimeout(wait); wait = setTimeout(store, 500) }; addEventListener('pagehide', () => { if (wait) store() })
const ask = () => new Promise(done => note(`<h2>How do you want to move the map?</h2><p>You can change this in Settings any time.</p><div class="row"><button class="go1" data-m="two">Two fingers move, one paints</button><button data-m="buttons">With the hand button, like Dave\u2019s</button></div>`, n => n.onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (m) { S.set.move = m; S.set.asked = 1; keep(); sm.look(); note(null); done() } }))

// ---- painting ----
const target = () => tool === 'erase' ? 0 : into, locked = k => frozen || M.lock || M.locked.includes(k)
export const freeze = v => { frozen = v }
const CLOSE = 12   // from this zoom in, blocks can be seen and painted
// In 3D a finger lands on a building before it reaches the ground, so what counts is the place the building stands in
let hp = null, hb = null; const house = p => { if (p !== hp) { hp = p; hb = sm.building(p) } return hb }
const spotOf = p => { const h = house(p); if (h) return h.at; const q = sm.map.unproject([p.x, p.y]); return [q.lng, q.lat] }
const blockAt = p => { if (!L.bk || sm.map.getZoom() < CLOSE - .3) return -1; const g = house(p)?.g ?? -1; return g >= 0 && L.bk.got.has(L.bk.chunkOf(g)) ? g : L.bk.at(...spotOf(p)) }
const under = p => { const g = blockAt(p); return g >= 0 ? L.bk.of(g) : house(p)?.u ?? L.find(...spotOf(p)) }
// A challenge can come with a rule, and some allow only one paint level
export let rule = '', only = null; export const may = l => !only || only.includes(l); let hid = false, fixed = new Set(); const HIDDEN = { veil: 'Hidden until you lift the veil', eye: 'Hidden until you weigh your districts' }, bars = (was, k) => rule === 'once' && was || fixed.has(was) || fixed.has(k)   // hid: this rule keeps the numbers out of sight. fixed: districts nobody can touch
export const setRule = (r, o = {}) => { rule = r ?? ''; hid = !!HIDDEN[rule]; fixed = new Set(rule === 'held' ? o.held : []); only = rule === 'wide' ? ['county'] : null; if (!may(level)) setLevel(only[0]); if (rule === 'once' && tool === 'erase') setTool('paint'); sm.hush(rule === 'eye'); sm.spin(rule === 'flip' ? 180 : 0); night(rule === 'dark'); if (P) { marks(); if (fixed.size) { M.locked = [...new Set([...M.locked, ...fixed])]; if (fixed.has(into)) into = P.t.findIndex((_, k) => k && !fixed.has(k)); list() } } for (const k of ['veil', 'eye']) document.body.classList.toggle(k, rule === k); if (hid && P) { if (['lean', 'swing'].includes(show.color)) show.color = 'map'; show.units = 'none'; setView('map') } }
// Blocks are numbered after the precincts, so L.n + g is block g wherever one list holds both
function give(i, k) {
  if (i >= L.n) return giveBlock(i - L.n, k); if (P.mark[i]) { const o = P.split.get(i); for (let b = 0; b < o.n; b++) giveBlock(o.first + b, k); return }
  const was = P.d[i]; if (was === k || locked(was) || locked(k) || bars(was, k)) return; if (!stroke.has(i)) stroke.set(i, was); P.d[i] = k; tint(i)
}
function giveBlock(g, k) {
  const u = L.bk.of(g), was = P.of(u, g); if (was === k || locked(was) || locked(k) || bars(was, k)) return; const o = crack(u); if (!o) return
  const key = L.n + g; if (!stroke.has(key)) stroke.set(key, was); o.d[g - o.first] = k; tintBlock(o, g - o.first)
}
function crack(u) {   // open a precinct into its blocks
  const o = P.split.get(u); if (o) return o; const t = L.bk?.got.get(L.bk.file[u]); if (!t && !L.cuts?.has(u)) return null; const n = P.open(u, t); tint(u); for (let b = 0; b < n.n; b++) tintBlock(n, b); return n
}
const rims = new Map(), rimOf = i => { const l = wide(i); if (!l) return null; const k = `${level[1]}${level === 'county' ? L.u.county[i] : L.city[i]}`; if (!rims.has(k)) { const on = new Uint8Array(L.n); for (const j of l) on[j] = 1; rims.set(k, shapeOf(trace(L.t, u => on[u] - 1, 1), 0)); if (rims.size > 60) rims.delete(rims.keys().next().value) } return { k, at: rims.get(k) } }
// everything one touch covers: a county, a city, or nothing more than the precinct itself
const wide = i => level === 'county' ? L.byCounty[L.u.county[i]] : level === 'city' && L.city[i] ? L.byCity[L.city[i]] : null
const cover = i => { if (i < 0) return; const l = wide(i); if (l) for (const j of l) give(j, target()); else give(i, target()) }
// A split precinct is several pieces, one for each district in it and one for what's still empty. At the Precinct level the brush treats each piece as a precinct of its own, as Dave's does, so filling in the rest of one leaves the blocks already painted alone
const cutOf = o => L.cuts.get(o.u), midsOf = o => cutOf(o).mids ??= Array.from({ length: o.n }, (_, b) => { const q = boxOf(o.t, b); return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2] })
const nearest = (l, x, y, ok) => { let best = -1, d = Infinity; l.forEach(([a, b], i) => { const z = (a - x) ** 2 + (b - y) ** 2; if (z < d && (!ok || ok(i))) { d = z; best = i } }); return best }
const pieceAt = (u, p) => { const o = P.split.get(u), g = blockAt(p); if (g >= 0 && L.bk.of(g) === u) return o.d[g - o.first]; const [x, y] = spotOf(p), b = (cutOf(o).find ??= locator(o.t))(x, y); return o.d[b >= 0 ? b : nearest(midsOf(o), x, y)] }   // the district of the piece under the pointer, even from too far out to see blocks
function givePiece(u, was, k) {
  const o = P.split.get(u); if (was === k || locked(was) || locked(k) || bars(was, k)) return; for (let b = 0; b < o.n; b++) if (o.d[b] === was) giveBlock(o.first + b, k)
  const f = cutShapes.get(o)?.l.find(x => x.k === was)?.f; if (f) { sm.tintPiece(f.id, paintOf(k, u, -1)); stained.push(f.id) }   // seen from far out, a piece is one shape
}
const heartsOf = o => { const m = midsOf(o), by = new Map(); o.d.forEach((k, b) => { const a = o.area[b] || 1, w = by.get(k) ?? [0, 0, 0]; w[0] += m[b][0] * a; w[1] += m[b][1] * a; w[2] += a; by.set(k, w) }); return [...by].map(([k, [x, y, a]]) => [k, m[nearest(m, x / a, y / a, b => o.d[b] === k)]]) }   // one place inside each piece, close to its middle
const eachPiece = (x0, y0, x1, y1, f) => { for (const o of P.split.values()) { const b = cutOf(o).box ??= L.box(o.u); if (b[0] <= x1 && b[2] >= x0 && b[1] <= y1 && b[3] >= y0) for (const [k, at] of heartsOf(o)) f(o.u, k, at) } }
const touch = p => { const i = under(p); i >= 0 && P.mark[i] && !wide(i) ? givePiece(i, pieceAt(i, p), target()) : cover(i) }   // whatever is under the brush itself
function dabBlocks(p) {
  const bk = L.bk, g = blockAt(p); if (g >= 0) giveBlock(g, target()); if (brush === 1 || brush === 5 || !bk) return
  const r = { 2: 14, 3: 30, 4: 60 }[brush], q = [[p.x - r, p.y - r], [p.x + r, p.y - r], [p.x + r, p.y + r], [p.x - r, p.y + r]].map(c => sm.map.unproject(c)), x = q.map(c => c.lng), y = q.map(c => c.lat), [mx, my] = spotOf(p), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), rx = (x1 - x0) / 2, ry = (y1 - y0) / 2
  for (const c of bk.near(x0, y0, x1, y1)) { const t = bk.got.get(c); if (!t) continue; const m = bk.mids(t); for (let f = 0; f < t.n; f++) if (((m[f * 2] - mx) / rx) ** 2 + ((m[f * 2 + 1] - my) / ry) ** 2 <= 1) giveBlock(t.first + f, target()) }
}
function dab(p) {
  if (level === 'block') return dabBlocks(p)
  if (brush === 1 || level !== 'precinct') return touch(p)
  const r = { 2: 14, 3: 30, 4: 60 }[brush], q = [[p.x - r, p.y - r], [p.x + r, p.y - r], [p.x + r, p.y + r], [p.x - r, p.y + r]].map(c => sm.map.unproject(c)), x = q.map(c => c.lng), y = q.map(c => c.lat)
  touch(p); const mid = spotOf(p), rx = (Math.max(...x) - Math.min(...x)) / 2, ry = (Math.max(...y) - Math.min(...y)) / 2, box = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)], inside = ([a, b]) => ((a - mid[0]) / rx) ** 2 + ((b - mid[1]) / ry) ** 2 <= 1
  for (const i of L.inBox(...box)) if (!P.mark[i] && inside(L.at(i))) cover(i)
  if (P.split.size) eachPiece(...box, (u, k, at) => { if (inside(at)) givePiece(u, k, target()) })
}
export const painting = () => level; export const people = i => { if (i < L.n) return L.u.pop[0][i]; const g = i - L.n, o = P.split.get(L.bk.of(g)); return o ? o.pop(g - o.first) : 0 }   // the paint level, and how many live in a precinct or a block
const many = n => n === 1 ? '1 precinct' : `${num(n)} precincts`, lots = n => n === 1 ? '1 block' : `${num(n)} blocks`; export const tellOf = l => { const b = l.filter(i => i >= L.n).length, p = l.length - b; return [p && many(p), b && lots(b)].filter(Boolean).join(' and ') || many(0) }
export const onStroke = new Set(), told = (s, kind) => { for (const f of onStroke) f(s, kind) }
function finish(words) { if (stroke?.size) { const s = stroke; if (rule === 'once') undoS = []; else undoS.push(s); if (undoS.length > 500) undoS.shift(); redoS = []; told(s, 'paint'); after(s); if (words) say(words) } stroke = null }
function after(s) { settle(new Set([...s.keys()].map(i => P.home(i)))); P.count(); refresh(P.moved); soon() }
function settle(us = P.split.keys()) { const l = new Map(); for (const u of us) if (P.mark[u]) l.set(u, P.split.get(u)); for (const u of P.tidy(l.values())) { const o = l.get(u); tint(u); for (let b = 0; b < o.n; b++) tintBlock(o, b, true) } }
function put(i, k) { if (i < L.n) { if (P.mark[i]) { const o = P.split.get(i); o.d.fill(k); for (let b = 0; b < o.n; b++) tintBlock(o, b) } P.d[i] = k; tint(i) } else { const g = i - L.n, o = crack(L.bk.of(g)); if (o) { o.d[g - o.first] = k; tintBlock(o, g - o.first) } } }
function swap(s) { const b = new Map(); for (const [i, k] of s) { b.set(i, P.is(i)); put(i, k) } after(b); return b }
export const relist = () => { if (P && tab === 'layers') layersTab() }, recount = () => { if (!P) return; today(true); P.count(true); refresh() }
const lacks = s => { const f = new Set(); for (const i of s.keys()) if (i >= L.n) { if (!L.bk) return true; const g = i - L.n, u = L.bk.of(g); if (!P.split.has(u) && !L.cuts?.has(u) && !L.bk.got.has(L.bk.file[u])) f.add(L.bk.file[u]) } return f.size ? f : null }
async function fetched(s, then) { try { const bk = await blocks(L), f = lacks(s); if (f) for (const c of f) await bk.want(c); then() } catch { say('That step needs the internet the first time') } }
export function undo() { const s = undoS.at(-1); if (!s || stroke) return; if (lacks(s)) return fetched(s, undo); undoS.pop(); told(s, 'undo'); redoS.push(swap(s)); marks() }
export function redo() { const s = redoS.at(-1); if (!s || stroke) return; if (lacks(s)) return fetched(s, redo); redoS.pop(); undoS.push(swap(s)); marks() }
export function apply(f) { stroke = new Map(); const one = (i, k) => { if (i < L.n && P.mark[i]) { const o = P.split.get(i); for (let b = 0; b < o.n; b++) one(L.n + o.first + b, k); return } const was = P.is(i); if (was !== k && !bars(was, k)) { if (!stroke.has(i)) stroke.set(i, was); put(i, k) } }; f(one); const n = [...stroke.keys()]; finish(); return n }
function box(a, b) { const c = $('box'), x = c.getContext('2d'); c.width = c.clientWidth; c.height = c.clientHeight; if (a) { x.strokeStyle = '#fff'; x.setLineDash([6, 4]); x.lineWidth = 2; x.fillStyle = '#ffffff22'; x.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); x.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y) } }
// One rule turns the lights out: only the ground around the brush can be seen
let lamp = null; const night = on => { if (!on) { lamp?.remove(); lamp = null; return } if (lamp) return; lamp = document.createElement('div'); lamp.id = 'lamp'; lamp.setAttribute('aria-hidden', 'true'); $('box').after(lamp); const m = $('map'); beam(m.clientWidth / 2, m.clientHeight / 2) }, beam = (x, y) => { if (lamp) { lamp.style.setProperty('--x', `${x}px`); lamp.style.setProperty('--y', `${y}px`) } }
for (const t of ['pointermove', 'pointerdown']) $('map').addEventListener(t, e => { if (!lamp) return; const r = $('map').getBoundingClientRect(); beam(e.clientX - r.left, e.clientY - r.top) }, { passive: true, capture: true })
function ring(p) { const c = $('box'), x = c.getContext('2d'); if (c.width !== c.clientWidth || c.height !== c.clientHeight) { c.width = c.clientWidth; c.height = c.clientHeight } else x.clearRect(0, 0, c.width, c.height); LOOK().mark(x, p, level === 'precinct' || level === 'block' ? { 1: 9, 2: 14, 3: 30, 4: 60 }[brush] ?? 9 : 13) }
let ctrl = false; addEventListener('keydown', e => { ctrl = e.ctrlKey || e.metaKey }); addEventListener('keyup', e => { ctrl = e.ctrlKey || e.metaKey; if (e.key === ' ' && sm.controls) { sm.controls.borrowed = false; cursor() } })
const name = i => i >= L.n ? blockName(i - L.n) : `${L.u.names[i] || L.u.ids[i]}, ${L.u.counties[L.u.county[i]]}`, blockName = g => { const u = L.bk.of(g), t = L.bk.got.get(L.bk.file[u]); const n = L.u.names[u] || L.u.ids[u]; return `Block ${t ? String(t.block[g - t.first]).padStart(4, '0') : ''}, ${/^\d+$/.test(n) ? 'precinct ' : ''}${n}` }
let tapped = 0; const leanOf = i => { const [d, r, all] = votesOf(L, P.vote, P.shift); return d[i] + r[i] ? lead(gap(d[i], r[i], all[i])) : 'no votes' }
function hook() {
  const on = sm.on; for (const k in on) delete on[k]; sm.controls.drawing = true; setTool('paint')
  on.tap = (p, sel) => {
    const i = under(p), t = performance.now(); if (!sel) { if (tool === 'move' && S.set.move !== 'two' && t - tapped < 350) setTool('paint'); tapped = t; if (i >= 0) { seenBlock = blockAt(p); pickInfo(i, p); peek(i, seenBlock, p) } return }
    if (i < 0) return; if (level === 'block' && blockAt(p) < 0) return sm.map.getZoom() >= CLOSE ? scout(true) : closer(i, p); const g = blockAt(p), part = level !== 'block' && P.mark[i] && !wide(i) ? pieceAt(i, p) : -1; stroke = new Map(); dab(p); const n = stroke.size, all = tellOf([...stroke.keys()]); finish(); if (level === 'block') return say(locked(P.of(i, g)) && !n ? `District ${title(P.of(i, g))} is locked` : `${brush > 1 ? lots(n) : blockName(g)}${tool === 'erase' ? ': no district' : ` ${brush > 1 && n !== 1 ? 'are' : 'is'} in ${title(target())}`}`); const k = part < 0 ? P.d[i] : n ? target() : part, what = brush > 1 && level === 'precinct' ? all : part >= 0 && P.mark[i] ? `${part || !n || P.split.get(i).d.includes(0) ? 'Part' : 'The rest'} of ${name(i)}` : level === 'county' ? L.u.counties[L.u.county[i]] : level === 'city' && L.city[i] ? L.u.cities[L.city[i] - 1] : name(i)
    say(locked(k) && !n ? `District ${title(k)} is locked` : tool === 'erase' ? `${what}: no district` : `${what} is in ${title(k)}`)
  }
  on.paintStart = p => { hoverId = -1; if (level === 'block' && blockAt(p) < 0) { stroke = null; last = p; return sm.map.getZoom() >= CLOSE ? scout(true) : say('Tap a precinct to see its blocks') } stroke = new Map(); last = p; boxAt = brush === 5 || ctrl ? p : null; if (!boxAt) { dab(p); ring(p) } say(tool === 'erase' ? 'Erasing' : `Painting ${title(into)}`) }
  on.paintMove = p => { if (!stroke) return; if (boxAt) { last = p; return box(boxAt, p) } const n = Math.max(1, Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / (brush > 1 ? 12 : 4))); for (let i = 1; i <= n; i++) dab({ x: last.x + (p.x - last.x) * i / n, y: last.y + (p.y - last.y) * i / n }); last = p; ring(p) }
  on.paintCount = () => stroke?.size ?? 0; on.paintCancel = () => { for (const [i, k] of stroke ?? []) put(i, k); for (const id of stained.splice(0)) sm.tintPiece(id, null); settle(); stroke = null; boxAt = null; box() }
  on.paintEnd = () => { if (!stroke) return box(); if (boxAt && level === 'block') { const q = [[Math.min(boxAt.x, last.x), Math.min(boxAt.y, last.y)], [Math.max(boxAt.x, last.x), Math.max(boxAt.y, last.y)]], X = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => sm.map.unproject([q[a][0], q[b][1]])), xs = X.map(v => v.lng), ys = X.map(v => v.lat); for (const c of L.bk.near(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))) { const t = L.bk.got.get(c); if (!t) continue; const m = L.bk.mids(t); for (let f = 0; f < t.n; f++) { const v = sm.map.project([m[f * 2], m[f * 2 + 1]]); if (v.x >= q[0][0] && v.x <= q[1][0] && v.y >= q[0][1] && v.y <= q[1][1]) giveBlock(t.first + f, target()) } } boxAt = null } if (boxAt) { const x0 = Math.min(boxAt.x, last.x), x1 = Math.max(boxAt.x, last.x), y0 = Math.min(boxAt.y, last.y), y1 = Math.max(boxAt.y, last.y), c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(q => sm.map.unproject(q)), X = c.map(q => q.lng), Y = c.map(q => q.lat); const box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], inside = at => { const q = sm.map.project(at); return q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1 }; for (const i of L.inBox(...box)) if ((!P.mark[i] || wide(i)) && inside(L.at(i))) cover(i); if (level !== 'county' && P.split.size) eachPiece(...box, (u, k, at) => { if (!wide(u) && inside(at)) givePiece(u, k, target()) }); boxAt = null } box(); const n = tellOf([...stroke?.keys() ?? []]); finish(tool === 'erase' ? `Erased ${n}` : `Painted ${n} into ${title(into)}`) }
  on.hover = p => { const g = blockAt(p), i = under(p), k = g >= 0 && (level === 'block' || watching('block')) ? L.n + g : i >= 0 && P.mark[i] && level !== 'county' ? -2 - i * 1000 - pieceAt(i, p) : i; if (k !== hoverId) { hoverId = k; seenBlock = g; if (i >= 0) pickInfo(i, p) } peek(i, g, p) }; on.leave = () => peek(-1)
  on.hold = p => { const i = under(p); if (i < 0) return; const g = blockAt(p), r = $('map').getBoundingClientRect(), k = g >= 0 ? P.of(i, g) : P.mark[i] ? pieceAt(i, p) : P.d[i], c = L.u.county[i], anchor = { getBoundingClientRect: () => ({ left: r.left + p.x, bottom: r.top + p.y }), setAttribute() {}, contains: () => false }; const x = g >= 0 && level === 'block' && !hid ? pieceOf(g) : null; seenBlock = g; pickInfo(i, p); open(anchor, [...(x ? [{ html: `${esc(blockName(g))}: ${num(x.v[0])} ${x.v[0] === 1 ? 'person' : 'people'}`, tag: 'p' }] : []), { html: `${esc(name(i))}: ${hid ? '' : `${leanOf(i)}, `}${rule === 'eye' ? '' : `${num(L.u.pop[0][i])} people, `}up to ${num(L.u.land[1][i])} ft`, tag: 'p' }, { t: `Paint all of ${L.u.counties[c]}`, go: () => { stroke = new Map(); for (const j of L.byCounty[c]) give(j, into); finish() } }, ...(L.city[i] && may('city') ? [{ t: `Paint all of ${L.u.cities[L.city[i] - 1]}`, s: 'city', go: () => { stroke = new Map(); for (const j of L.byCity[L.city[i]]) give(j, into); finish() } }] : []), { t: k ? `Paint with district ${title(k)}` : 'Erase', go: () => k ? choose(k) : setTool('erase') }, ...(k ? [{ t: locked(k) ? `Unlock ${title(k)}` : `Lock ${title(k)}`, go: () => lock(k) }] : []), { t: only ? `Remove ${L.u.counties[c]}` : `Remove ${P.mark[i] ? 'this part ' : ''}from its district`, off: rule === 'once', go: () => { stroke = new Map(); if (!only && P.mark[i]) givePiece(i, k, 0); else for (const j of only ? L.byCounty[c] : [i]) give(j, 0); finish() } }, ...(!may('block') ? [] : P.mark[i] ? [{ t: 'Rejoin This Precinct', s: 'one district', go: () => rejoin([i]) }] : [{ t: 'Split This Precinct', s: 'by census block', go: () => { setLevel('block'); closer(i, p) } }]), { t: 'Add a Landmark Here\u2026', cut: true, go: () => kit('pin')(sm.map.unproject([p.x, p.y])) }]) }
}
// Step closer to a precinct, until its blocks can be painted
async function closer(i, p) {
  const at = p ? spotOf(p) : L.at(i), b = L.box(i), c = sm.map.cameraForBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 70, maxZoom: 15.5, bearing: sm.map.getBearing() }), far = !c || c.zoom < CLOSE + .3
  setView('map'); sm.map.easeTo({ center: far ? at : c.center, zoom: far ? CLOSE + .6 : c.zoom, duration: 800 })
  try { const bk = await blocks(L); await bk.want(bk.file[i], true); say(`${L.u.names[i] || L.u.ids[i]}: ${lots(bk.per[i])}`) } catch { say('The blocks here need the internet the first time') }
}
async function scout(aloud) {   // fetch the blocks in view, nearest first, so the brush always has something to hit
  if (!P || !may('block') || sm.map.getZoom() < CLOSE - .4) return; const me = L; if (aloud === true) say('Fetching the blocks here')
  try { const bk = await blocks(me), b = sm.map.getBounds(), c = sm.map.getCenter(), away = k => { const q = bk.box[k]; return Math.max(q[0] - c.lng, 0, c.lng - q[2]) + Math.max(q[1] - c.lat, 0, c.lat - q[3]) }; await Promise.all(bk.near(b.getWest(), b.getSouth(), b.getEast(), b.getNorth()).sort((x, y) => away(x) - away(y)).slice(0, 18).map(async k => { const t = await bk.want(k, true); if (P && L === me) dye(t) })) } catch { if (aloud === true) say('The blocks here need the internet the first time') }
}
function foresee() {   // on the way in with the Block brush: the neighborhood in the middle of the screen, ready by the time he's close enough to see it
  const z = sm.map.getZoom(); if (!P || level !== 'block' || z < 9.5 || z >= CLOSE - .4 || !L.bk?.near) return; const { lng: x, lat: y } = sm.map.getCenter(), bk = L.bk; for (const k of bk.near(x, y, x, y).slice(0, 2)) if (!bk.got.has(k)) bk.want(k, true).catch(() => 0)
}
function setLevel(l) {
  if (!may(l)) return say(`This challenge is painted by ${only[0]}`); const was = level; level = l; marks(); sm.edge('mesh', l === 'block'); if (l === 'block') { blocks(L).catch(() => 0); scout(); if (sm.map.getZoom() < CLOSE) say('Tap a precinct to see its blocks') } if ((was === 'block') !== (l === 'block') && deep(true)) color()
}
export function rejoin(l) { stroke = new Map(); for (const u of l) { const o = P.split.get(u); if (!o) continue; const k = P.d[u]; for (let b = 0; b < o.n; b++) giveBlock(o.first + b, k) } const n = l.filter(u => !P.split.size || [...P.split.get(u)?.d ?? []].every(k => k === P.d[u])).length; finish(); return n }
const cursor = () => { $('map').className = tool === 'move' || sm.controls.borrowed ? '' : 'paint' }
function setTool(t) { tool = t; sm.controls.tool = t === 'move' ? 'move' : 'select'; cursor(); for (const b of $('bar').querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === t) }
export function choose(k) { into = k; if (tool === 'erase') setTool('paint'); list(); info() }
const lock = k => { if (fixed.has(k)) return say(`${title(k)} was here first, so it stays locked`); M.locked = M.locked.includes(k) ? M.locked.filter(x => x !== k) : [...M.locked, k]; list(); soon() }
let digits = '', dt; const DEEP = ['county', 'city', 'precinct', 'block']
export function key(e) {
  const k = e.key; if (k === ' ') { e.preventDefault(); if (e.target.tagName === 'BUTTON') e.target.blur(); sm.controls.borrowed = true; cursor(); return true }
  if (k === 'Escape') { if (menuOpen()) return false; if (!$('note').hidden) note(null); else if (view !== 'map') setView('map'); return true }
  if (!S.set.keys) return false; const l = k.toLowerCase(), by = e.shiftKey ? -1 : 1, step1 = (all, now) => all[(all.indexOf(now) + by + all.length) % all.length]
  if (l === 'g') { const v = step1(DEEP.filter(may), level); if (v === level) return say(`This challenge is painted by ${v}`), true; setLevel(v); if (!(v === 'block' && sm.map.getZoom() < CLOSE)) say(`Paint level: ${v === 'block' ? 'census block' : v}`); return true }
  if (l === 'v') { setView(step1(VIEWS.map(x => x[0]), view)); return true }
  if (k === '[' || k === ']') { const b = Math.max(1, Math.min(5, brush + (k === ']' ? 1 : -1))); brush = b; if (tool === 'move') setTool('paint'); say(`Brush: ${brushMenu()[b - 1].t.toLowerCase()}`); return true }
  if (l === 'e' && rule !== 'once' || l === 'h' || l === 'f') { setTool({ e: 'erase', h: 'move', f: 'paint' }[l]); say({ e: 'Eraser', h: 'Move the map', f: 'Paint' }[l]); return true }
  if (l === 'x') { nextUnfit(); return true }
  if (l === 'o') { over('hush')(); return true }
  if (/^\d$/.test(k)) { clearTimeout(dt); digits += k; const done = () => { const n = +digits; digits = ''; if (!P) return; n === 0 ? setTool('erase') : n <= P.n && choose(n) }; if (digits === '0' || +digits * 10 > P.n) done(); else dt = setTimeout(done, 600); return true }
  return false
}

// ---- colors ----
let cd = []
const opts = () => ({ vote: P.vote, shift: P.shift, from: sinceVote(), group: show.group, base: show.base }), byPeople = k => k === 'group' || k === 'all', plainWay = c => ['map', 'only', 'none', 'lean'].includes(c)
// What a district adds up to. People are counted block by block where a precinct is split
const adds = (w, how) => { if (byPeople(how) && show.base !== 'cvap') return k => P.t[k][show.base === 'pop' ? 'tot' : 'vap']; if (how === 'height') return k => [P.t[k].lift, 1]; if (how === 'steep') return k => [P.t[k].steep * 10, 1]; const t = w.need.map(a => P.tally(a)); return k => t.map(a => a[k]) }
function districtColors() {
  const c = show.color, w = plainWay(c) ? null : way(L, c, opts()), sum = w && adds(w, c)
  return P.t.map((x, k) => !k ? LOOK().none : c === 'map' ? hue(k) : c === 'lean' ? x.dem + x.rep ? shade(x.m) : TOSS : c === 'only' ? k === into ? hue(k) : null : c === 'none' ? null : colorOf(w, sum(k)) ?? TOSS)
}
const PLACE = { c: () => [L.byCounty, L.u.county], t: () => [L.byCity, L.city] }
let unitTint = () => null
function unitTints() {
  if (show.units === 'none') return () => null; const w = way(L, show.units, opts())
  if (show.place !== 'p') { const [lists, at] = PLACE[show.place](), c = lists.map((l, j) => show.place === 't' && !j || !l.length ? null : colorOf(w, sums(w, l))); return i => c[at[i]] }
  const one = i => colorOf(w, w.need.map(a => a[i])); return byPeople(show.units) ? (i, g) => { const v = g >= 0 ? living(g) : null; return v ? colorOf(w, v) : one(i) } : one
}
const living = g => { const t = L.bk?.got.get(L.bk.chunkOf(g)); if (!t || show.base === 'cvap') return null; const at = (g - t.first) * 14 + (show.base === 'pop' ? 0 : 7); return t.people.subarray(at, at + 7) }   // who lives in one block
// While two maps are compared, land that stays where it was can fade, so what moved stands out
let apart = null, remap = null; const washed = new Map(), wash = c => { if (!washed.has(c)) { if (c.startsWith('hsl')) { washed.set(c, c.replace(/^hsl\(([\d.]+).*$/, 'hsl($1 9% 57%)')); return washed.get(c) } const r = c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : (c.match(/[\d.]+/g) ?? [150, 150, 150]).map(Number); washed.set(c, `rgb(${[0, 1, 2].map(i => Math.round(r[i] * .16 + 146 * .84))})`) } return washed.get(c) }
export function dim(f, again) { apart = f; remap = again ?? null; color(); pieces() }
const CLEAR = 'rgba(0,0,0,0)', BARE = '#8c8d92', paintOf = (k, i, g) => { const c = hueAt(k, i, g); return apart && !apart(k, i, g) ? wash(c) : c }, hueAt = (k, i, g) => (show.units === 'none' || show.color !== 'none' && show.color !== 'only' ? cd[k] : null) ?? unitTint(i, g) ?? (show.color === 'only' ? '#55565c' : BARE)
function tint(i) { if (sm.ink(i, P.mark[i] ? CLEAR : paintOf(P.d[i], i, -1))) sm.stain('p', i, wall(i)) }
const wall = i => sm.inks[i] === CLEAR ? paintOf(P.d[i], i, -1) : sm.inks[i]   // a split precinct's buildings keep its main color until each one knows its block
const walls = () => { if (!P || !sm.raised()) return; for (let i = 0; i < L.n; i++) sm.stain('p', i, wall(i)); for (const [g, c] of sm.dyed) sm.stain('b', g, c) }; addEventListener('tall', walls)
// Blocks are only colored where they differ from the precinct around them: in split precincts, and when he shades by a group's share up close
const setBlock = (g, c) => { if (sm.dye(g, c)) sm.stain('b', g, c ?? null) }
const deep = any => (any || level === 'block') && byPeople(show.units) && show.place === 'p' && show.base !== 'cvap' && (show.color === 'none' || show.color === 'only') && !hid
function tintBlock(o, b, off) { const g = o.first + b; setBlock(g, off && !deep() ? undefined : paintOf(off ? P.d[o.u] : o.d[b], o.u, g)) }
function dye(t) { if (!deep()) return; for (let f = 0; f < t.n; f++) { const g = t.first + f, u = t.units[t.unit[f]]; setBlock(g, paintOf(P.of(u, g), u, g)) } }
let wasDeep = false
export function color() {
  cd = districtColors(); unitTint = unitTints(); for (let i = 0; i < L.n; i++) tint(i); const d = deep()
  if (d !== wasDeep) { wasDeep = d; sm.sink(d); sm.map.setLayerZoomRange('units', 0, d ? CLOSE : 24) } if (!d) for (const g of [...sm.dyed.keys()]) if (!P.mark[L.bk.of(g)]) setBlock(g)   // blocks that were colored for an earlier map
  for (const o of P.split.values()) for (let b = 0; b < o.n; b++) tintBlock(o, b); if (d) for (const t of L.bk?.got.values() ?? []) dye(t); legend()
}
export function override(f) { cd = f ?? districtColors(); for (let i = 0; i < L.n; i++) tint(i); for (const o of P.split.values()) for (let b = 0; b < o.n; b++) tintBlock(o, b) }
let serial = 0; const cutShapes = new WeakMap(), stained = []   // each split precinct's shapes, kept until one of its blocks moves. stained: the ones this stroke has colored
function cutOut(o) { let w = cutShapes.get(o); if (!w || w.d.some((k, b) => k !== o.d[b])) { const ks = [...new Set(o.d)], t = trace(o.t, v => ks.indexOf(o.d[v]), ks.length); cutShapes.set(o, w = { d: o.d.slice(), l: ks.map((k, j) => ({ k, g: { type: 'MultiPolygon', coordinates: shapeOf(t, j) } })).filter(x => x.g.coordinates.length) }) } return w }
function pieces() {   // split precincts seen from far out: one shape for each district's part
  const f = []
  for (const o of P.split.values()) {
    for (const x of cutOut(o).l) { const c = paintOf(x.k, o.u, -1); if (x.f?.properties.c !== c) x.f = { type: 'Feature', id: ++serial, properties: { c }, geometry: x.g }; f.push(x.f) }
  }
  sm.setChanged('pieces', f); stained.length = 0
}
// The key for whatever the precincts are shaded by
export function legend(off) {
  sm.strong(off !== null && !!P && show.units !== 'none' && (show.color === 'none' || show.color === 'only'))
  const bare = show.color === 'none' || show.color === 'only', how = off === null || !P || hid ? 'none' : bare ? show.units : plainWay(show.color) ? 'none' : show.color, voted = ['lean', 'swing', 'turnout'].includes(how), menu = () => open($('key'), votes(L, P.vote, setVote, M.ch ? null : newer))
  sm.thank(off !== null && P && !hid && ((voted || show.color === 'lean') && recent(P.vote) || how === 'swing' && recent(sinceVote())) ? CREDIT.map : '')
  how === 'none' ? keyBox() : keyBox(way(L, how, opts()).key() + (bare && show.place !== 'p' ? `<small class="by">${show.place === 'c' ? 'By county' : 'By city or town'}</small>` : ''), voted ? menu : null)
}
// One tap shows how each precinct votes, and another goes back
let before = null
const unlean = () => { show.color = before?.color && before.color !== 'none' ? before.color : 'map'; show.units = 'none'; show.place = 'p'; before = null }
export function leanView(v = !(show.units === 'lean' && show.color === 'none')) { if (hid) return say(HIDDEN[rule]); if (v) { before = { color: show.color }; show.color = 'none'; show.units = 'lean'; show.place = 'p' } else unlean(); color(); pieces(); if (tab === 'colors') colorsTab(); $('mLean').setAttribute('aria-pressed', v); peek(-1) }
export const leaning = () => !!P && show.units === 'lean' && show.place === 'p' && show.color === 'none'

// ---- redraw after a change ----
let spots = new Map()
export function refresh(changed) {
  if (!P) return
  remap?.(); if (!changed || show.color !== 'map' || apart) color(); sm.districts(P); pieces()
  // labels sit on the precinct nearest the district's middle, which is quick and never outside it
  const { area, xy } = L.u, N = P.n + 1, X = new Float64Array(N), Y = new Float64Array(N), W = new Float64Array(N), near = new Float64Array(N).fill(1e9), at = new Int32Array(N).fill(-1), want = new Uint8Array(N); for (const k of changed ?? P.t.keys()) if (k) P.t[k].num ? want[k] = 1 : spots.delete(k)
  if (want.includes(1)) { for (let i = 0; i < L.n; i++) { const k = P.d[i]; if (!want[k]) continue; const a = area[i] || 1; X[k] += xy[i * 2] / 1e4 * a; Y[k] += xy[i * 2 + 1] / 1e4 * a; W[k] += a } for (let i = 0; i < L.n; i++) { const k = P.d[i]; if (!want[k]) continue; const z = (xy[i * 2] / 1e4 - X[k] / W[k]) ** 2 + (xy[i * 2 + 1] / 1e4 - Y[k] / W[k]) ** 2; if (z < near[k]) { near[k] = z; at[k] = i } } }
  for (const k of changed ?? P.t.keys()) if (want[k]) spots.set(k, at[k] < 0 ? null : L.at(at[k]))
  if (!changed) for (const k of spots.keys()) if (k > P.n || !P.t[k]?.num) spots.delete(k)
  const words = labels(); sm.names(words ? [...spots].map(([k, at]) => ({ t: words(k), at, size: P.t[k].area })) : [])
  $('bYear').textContent = voteShort(); list(); info(); chart(); if (view !== 'map') setView(view)
  for (const [k, on] of [['undo', undoS.length], ['redo', redoS.length]]) { const b = $('bar').querySelector(`[data-do="${k}"]`); if (b) b.disabled = !on }
  for (const f of onChange) f()
}
// What each district's label says. Anything but a plain number or name comes after it, so he always knows which district it is
export const LABELS = [['none', 'None'], ['name', 'Numbers or Names'], ['lean', 'Partisan Lean'], ['swing', 'Swing'], ['pop', 'People'], ['off', 'Off the Ideal'], ['group', 'Group Share']]
function labels() {
  const v = show.label; if (v === 'none') return null; if (v === 'name') return title; const say1 = f => k => `${title(k)}: ${f(P.t[k], k)}`; if (hid && v !== 'pop' && v !== 'off' || rule === 'eye') return title
  if (v === 'lean') return say1(x => x.dem + x.rep ? lead(x.m) : 'no votes'); if (v === 'pop') return say1(x => num(x.pop)); if (v === 'off') return say1(x => `${signed(x.off * 100, 2)}%`)
  const w = way(L, v, opts()), sum = adds(w, v); return say1((x, k) => { const n = w.value(sum(k)); return n === null ? '\u2013' : v === 'group' ? pct(n * 100, 0) : lead(n) })
}
function chart() { const c = side.tally(P.t.slice(1).filter(x => x.dem + x.rep).map(x => ({ m: x.m }))); c.T += P.t.slice(1).filter(x => !(x.dem + x.rep)).length; side.ring(c, `${c.D.reduce((a, b) => a + b)}\u2013${c.R.reduce((a, b) => a + b)}`); side.party(c, false) }
let placed = ''
function layers() { if (show.city && placed !== L.st) { placed = L.st; sm.places(L.st, Int32Array.from(L.city)) } sm.see('city', show.city); sm.edge('fine', show.fine); sm.see('county', show.county); sm.edge('mesh', level === 'block') }
const limit = () => M.level === 'congress' ? .0075 : .1
let wrote = null   // the list as it was last written, so only the rows that read differently are written again
function list() {
  const b = $('left'); if (tab !== 'districts') return; const eq = Math.round(P.total / P.members)
  const lean = x => x.dem + x.rep ? `<span class="${x.m > 0 ? 'D' : 'R'}">${lead(x.m)}</span>` : '<span class="dim">empty</span>', at = document.activeElement?.closest?.('#left [data-by]')?.dataset.by
  const [, back, by] = /^(-?)(\w+)$/.exec(S.set.order) ?? [0, '', 'k'], worth = BY[by]?.[1] ?? BY.k[1], rows = P.t.map((x, k) => [x, k]).slice(1).sort((p, q) => (worth(...p) - worth(...q)) * (back ? -1 : 1) || p[1] - q[1]), left = P.t.slice(1).filter(unfit).length, off = (x, k) => { const d = Math.round(x.pop - P.fair(k)); return `<span class="dev ${unfit(x) ? 'warn' : ''}" title="${d ? `${num(Math.abs(d))} ${d > 0 ? 'over' : 'short of'} ${num(P.fair(k))}` : 'Exactly even'}">${signed(x.off * 100, 2)}%<small>${d ? (d > 0 ? '+' : '\u2212') + num(Math.abs(d)) : 'even'}</small></span>` }
  const head = `<div class="rowd hd"><span></span>${Object.entries(BY).map(([k, [t]]) => `<button data-by="${k}" aria-pressed="${k === by}" title="Sort by ${t.toLowerCase()}">${t}${k === by ? `<i aria-hidden="true">${back ? '\u25BC' : '\u25B2'}</i>` : ''}</button>`).join('')}</div>`, made = [[P.t[0], 0], ...rows].map(([x, k]) => k ? `<div class="rowd" role="button" tabindex="0" data-k="${k}" aria-pressed="${k === into}"><button class="lk ${locked(k) ? 'on' : ''}" data-l="${k}" aria-pressed="${locked(k)}" aria-label="Lock district ${esc(title(k))}" title="${locked(k) ? 'Unlock' : 'Lock'}">${icon(locked(k) ? 'lock' : 'unlock')}</button><i style="background:${hue(k)};color:${inkOn(hue(k))}">${esc(title(k))}</i><span class="pop">${num(x.pop)}</span>${x.pop ? off(x, k) : '<span>\u2013</span>'}${lean(x)}</div>` : `<div class="rowd un"><span></span><i style="background:${LOOK().none}"></i><span class="pop">${num(x.pop)}</span><span class="dim">${x.pop ? 'no district yet' : 'all assigned'}</span></div>`), foot = `<div class="ideal"><span>Ideal: ${num(eq)}${P.members === P.n ? '' : ' a seat'}</span><button data-next ${left || P.t[0].pop ? '' : 'disabled'}>${left || P.t[0].pop ? 'Next Unfinished' : 'All Even'}${left ? `<small>${left}</small>` : ''}</button></div>`, body = b.querySelector('.body'), old = wrote
  if (body && old?.body === body && old.head === head && old.made.length === made.length) { made.forEach((h, i) => { if (h !== old.made[i]) body.children[i + 1].outerHTML = h }); if (foot !== old.foot) b.querySelector('.ideal').outerHTML = foot; wrote = { body, head, made, foot }; return }
  const top = body?.scrollTop ?? 0; panel(head + made.join(''), foot); wrote = { body: b.querySelector('.body'), head, made, foot }; wrote.body.scrollTop = top; if (at) b.querySelector(`[data-by="${at}"]`)?.focus()
}
const BY = { k: ['District', (x, k) => k], pop: ['Population', x => x.pop], off: ['Deviation', x => x.pop ? Math.abs(x.off) : 9], m: ['Lean', x => x.dem + x.rep ? x.m : 1e3] }, unfit = x => !x.num || Math.abs(x.off) > limit() / 2
export function nextUnfit() {   // the next district, after the one he's on, that is empty or too far from even
  const l = P.t.map((_, i) => (into + i) % (P.n + 1)).filter(k => k && k !== into && unfit(P.t[k])).concat(unfit(P.t[into]) ? [into] : []); if (!l.length) return P.t[0].pop ? findLoose() : say('Every district is within the limit')
  const k = l[0], x = P.t[k], d = Math.round(x.pop - P.fair(k)); choose(k); if (x.num) zoomTo(P.spots(k)); say(x.num ? `District ${title(k)} ${d < 0 ? 'needs' : 'is over by'} ${num(Math.abs(d))} ${d < 0 ? 'more people' : 'people'}` : `District ${title(k)} is empty`)
}
const ballots = () => inOrder(Object.keys(L.u.votes).filter(k => !M.ch || !late(k))), locked2 = () => !L.newer && !M.ch, sinceVote = () => show.from ?? Object.keys(L.u.votes)[0]   // challenges keep to the older votes
async function newer() { const v = await unlock(L); if (!v || !P) return; if (tab === 'colors') colorsTab(); setVote(v); say(`Votes: ${voteName(v)}`) }
const VOTES = (sel, more) => (locked2() ? `<option value="newer">${ROW}</option>` : '') + [...(sel.startsWith('mix:') ? [sel] : []), ...ballots()].map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${voteName(k)}${howReal(L, k) && !k.startsWith('mix:') ? `, ${howReal(L, k)}` : ''}</option>`).join('') + (more ? '<option value="build">Build a Blend\u2026</option>' : '')
const pick = (id, label, opts, cur) => `<label>${label}<select data-set="${id}">${opts.map(([v, t]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`
const tick = (id, label, on) => `<label class="c">${label}<input type="checkbox" data-tick="${id}" ${on ? 'checked' : ''}></label>`
const GN = GROUPS, KINDS = [['none', 'None'], ...WAYS]
const aboutNew = () => !newest(P.vote) ? '' : L.fit ? `<p class="dim est">The state\u2019s final counts, precinct by precinct. Where lines have moved since 2020, each new precinct\u2019s count is ${word('fit', 'fitted')} to the old ones.</p>` : !howReal(L, P.vote) ? '' : `<p class="dim est">${howReal(L, P.vote) === 'estimate' ? `${L.est?.includes(P.vote) ? 'This race\u2019s counts' : 'Counts'} by precinct aren\u2019t ready here yet. These are` : `Real counts, precinct by precinct, for ${pct(L.real * 100, 0)} of the votes. The rest are`} ${word('est', 'estimates')}, and they add up to the real ${L.u.votes['26_SEN'] || L.u.votes['26_GOV'] ? 'result in each county' : 'result in each House district'}.</p>`
function colorsTab() {
  if (HIDDEN[rule]) return panel(`<div class="opt"><p class="dim">${HIDDEN[rule]}.</p></div>`); const at = p => show.place === p ? show.units : 'none'
  panel(`<div class="opt">${pick('color', 'Color districts by', [['map', 'Map Colors'], ...WAYS.map(([k, n]) => [k, k === 'height' ? 'Average Height' : n]), ['only', 'Only Current'], ['none', 'None']], show.color)}${pick('unitsp', 'Color precincts by', KINDS, at('p'))}${pick('unitsc', 'Color counties by', KINDS, at('c'))}${L.u.cities.length ? pick('unitst', 'Color cities by', KINDS, at('t')) : ''}${pick('group', 'Group', GN, show.group)}${pick('base', 'Counting', BASES, show.base)}<label>Votes<select data-set="vote">${VOTES(P.vote, true)}</select></label>${aboutNew()}<label>Swing since<select data-set="from">${VOTES(sinceVote())}</select></label><button data-act="tpl" class="wide">Templates\u2026</button></div>`)
}
// Coloring places turns the districts' own colors off, and the other way round, so he always sees what he just chose
async function paintBy(s, v) {
  const was = { color: show.color, units: show.units, place: show.place }; if (s === 'color') { show.color = v; if (v !== 'none' && v !== 'only') { show.units = 'none'; show.place = 'p' } } else { show.units = v; show.place = v === 'none' ? 'p' : s[5]; if (v !== 'none' && show.color !== 'only') show.color = 'none'; if (v === 'none' && show.color === 'none') show.color = 'map' }
  if (NEEDS.includes(v) && !L.more) { const me = L; say('Getting the Census Bureau\u2019s estimates', true); try { await fetchMore(L); say('Ready') } catch { Object.assign(show, was); say('That needs the internet the first time') } if (L !== me || !P) return }
  before = null; $('mLean').setAttribute('aria-pressed', leaning()); color(); pieces(); if (tab === 'colors') colorsTab(); soon()
}
const head = t => `<h4>${t}</h4>`, soft = (k, on) => on ? `<input type="range" class="soft" min="10" max="100" step="5" value="${S.set.soft?.[k] ?? 100}" data-soft="${k}" aria-label="Strength of ${SOFT[k]}" title="Strength">` : ''
const SOFT = { county: 'county lines', city: 'city lines', fine: 'precinct lines', dist: 'district lines', water: 'rivers and water', lines: 'contour lines and ridgelines', relief: 'mountains', houses: 'buildings', dots: 'dots', tribal: 'tribal lands' }, tick2 = (id, label, on, k = id) => `<label class="c">${label}${soft(k, on)}<input type="checkbox" data-tick="${id}" ${on ? 'checked' : ''}></label>`
function layersTab() {
  const s = S.set, back = s.topo ? 'topo' : s.sat ? 'sat' : s.streets ? 'streets' : 'plain'
  panel(`<div class="opt">${pick('back', 'Background map', sm.BACKS, back)}<label>Color strength<input type="range" min="10" max="100" value="${s.strength}" data-tick="strength"></label>${pick('label', 'District labels', LABELS, show.label)}${head('Population numbers')}${LEVELS.map(([k, t]) => tick(k, t, s[k])).join('')}${head('Lines')}<label class="c">Districts${soft('dist', true)}<span class="nob"></span></label>${tick2('county', 'Counties', show.county)}${tick2('city', 'Cities and Towns', show.city)}${tick2('fine', 'Precincts', show.fine)}${tick2('tribal', 'Tribal Lands', s.tribal)}${head('Names')}${tick('towns', 'Towns and Counties', s.towns)}${head('Land')}${tick2('houses', '3D Buildings', s.houses)}${tick2('water', 'Rivers and Water', s.water)}${tick2('contours', 'Contour Lines', s.contours || s.topo, 'lines')}${tick2('ridges', 'Ridgelines', s.ridges, 'lines')}${tick2('relief', 'Mountains', s.relief)}${tick('neighbors', 'Neighboring Land', s.neighbors)}${head('People')}${tick2('dots', 'Dot Map', show.dots)}${show.dots ? '<div id="dotkey" class="dim" style="font-size:14px"></div>' : ''}</div>`)
}
function topsTab() { panel(''); over('draw')().then(() => over('panel')()) }
export function panel(html, foot = '') { $('left').innerHTML = `<div class="ttl"><b>${PANELS.find(p => p[0] === tab)[1]}</b><button data-close aria-label="Close this panel" title="Close">${icon('close')}</button></div><div class="body">${html}</div>${foot}` }
$('left').addEventListener('click', e => { const l = e.target.closest('[data-l]'), k = e.target.closest('[data-k]'), z = e.target.closest('[data-z]'); if (e.target.closest('[data-act]')) return import('./mymaps.js').then(m => m.templates()); if (e.target.closest('[data-close]')) turnTo(''); else if (e.target.closest('[data-next]')) nextUnfit(); else if (e.target.closest('[data-by]')) { const b = e.target.closest('[data-by]').dataset.by; S.set.order = S.set.order === b ? '-' + b : b; keep(); list() } else if (l) lock(+l.dataset.l); else if (k) choose(+k.dataset.k); else if (z) { const [t, i] = z.dataset.z.split('.'); frameOf((t === 'c' ? L.byCounty : L.byCity)[+i]) } })
$('left').addEventListener('input', e => { const d = e.target.dataset; if (d.soft) { S.set.soft = { ...S.set.soft, [d.soft]: +e.target.value }; sm.look() } else if (d.tick === 'strength') { S.set.strength = +e.target.value; sm.look() } if (e.target.id === 'find') { const q = e.target.value.trim().toLowerCase(); for (const b of $('left').querySelectorAll('[data-z]')) b.hidden = !!q && !b.textContent.toLowerCase().includes(q) } })
const frameOf = l => { const b = [1e9, 1e9, -1e9, -1e9]; for (const i of l) L.box(i, b); setView('map'); sm.map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 50, bearing: sm.map.getBearing(), pitch: sm.map.getPitch(), duration: 700 }) }
function zoomTab() {
  const row = (k, l) => l.map((t, i) => [t, i]).sort((a, b) => a[0].localeCompare(b[0])).map(([t, i]) => `<button data-z="${k}.${i}">${esc(t)}</button>`).join('')
  panel(`<div class="opt"><input id="find" type="search" placeholder="Find a place" aria-label="Find a county or city" autocomplete="off"></div><div class="go">${L.u.cities.length ? `<p>Cities and towns</p>${row('t', L.u.cities).replace(/data-z="t\.(\d+)"/g, (_, i) => `data-z="t.${+i + 1}"`)}` : ''}<p>Counties</p>${row('c', L.u.counties)}</div>`)
}
$('left').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.k) { e.preventDefault(); e.stopPropagation(); choose(+e.target.dataset.k) } })
$('left').addEventListener('dblclick', e => { const k = +e.target.closest('[data-k]')?.dataset.k; if (k) rename(k) })
$('left').addEventListener('change', e => { const s = e.target.dataset.set, v = e.target.value, t = e.target.dataset.tick; if (e.target.dataset.soft) { keep(); return } if (s === 'back') { sm.backdrop(v); layersTab() } else if (s === 'label') { show.label = v; refresh(new Set()); soon() } else if (s === 'color' || /^units/.test(s)) paintBy(s, v); else if (s) { if (v === 'build') { colorsTab(); return kit('blend')() } if (v === 'newer') { colorsTab(); return newer() } s === 'vote' ? setVote(v) : show[s] = v; if (s !== 'vote' && show.label !== 'name') refresh(new Set()); color(); pieces(); colorsTab(); soon() } else if (t) { if (t === 'dots') { show.dots = +e.target.checked; layersTab(); kit('dots')(show.dots) } else if (t in show) { show[t] = +e.target.checked; layers(); layersTab(); soon() } else { S.set[t] = t === 'strength' ? +v : +e.target.checked; keep(); sm.look(); if (t !== 'strength') layersTab(); if (/^pop/.test(t)) HIDDEN[rule] && rule === 'eye' ? say(HIDDEN.eye) : hint(t); else if (t === 'houses' && S.set.houses && !sm.is3d()) say('Press 3D to see them') } } })
function rename(k) { const d = dialog(`<h2>District ${k}</h2><label>Name or number<input id="v" maxlength="12" value="${esc(title(k))}"></label><label>Color<input id="c" type="color" value="${/^#/.test(hue(k)) ? hue(k) : '#888888'}"></label><div class="row"><button class="go1" id="k">Save</button><button data-x>Cancel</button></div>`); d.querySelector('#k').onclick = () => { const v = d.querySelector('#v').value.trim(); v && v !== String(k) ? M.names[k] = v : delete M.names[k]; const c = d.querySelector('#c').value; if (c !== hue(k)) M.colors[k] = c; d.close(); refresh(); soon() } }
export const voteShort = () => { const y = P.vote.split('_')[0]; return /^\d\d$/.test(y) ? `\u2019${y}` : 'Mix' }
const voteRows = () => [{ html: 'Votes used for this map', tag: 'p' }, ...(locked2() ? [{ t: ROW, go: newer }] : []), ...ballots().map(k => ({ t: voteName(k), s: howReal(L, k), on: k === P.vote, go: () => setVote(k) })), { t: P.vote.startsWith('mix:') ? 'Change Your Blend\u2026' : 'Build a Blend\u2026', s: P.vote.startsWith('mix:') ? 'in use' : '', cut: true, go: () => kit('blend')() }]
export function setVote(v) { P.vote = v; today(); P.count(); refresh(); soon() }

// ---- what's under the pointer ----
let hovering = -1, seenBlock = -1
export function peek(i, g = -1, p) {   // an outline around this spot, and when precincts are shaded, how it voted
  if (!P) return; const small = i >= 0 && g >= 0 && level === 'block', big = p && i >= 0 && tool !== 'move' ? rimOf(i) : null, cut = p ? partOf(i, p) : null; big ? ring1(L, big.k, big.at) : cut?.at ? ring1(L, `part${cut.id}`, cut.at) : ring1(L, !p || i < 0 || level === 'block' && !small || level === 'county' ? -1 : small ? L.n + g : i)
  if (i < 0 || !p || show.units === 'none' || show.color !== 'none' && show.color !== 'only' || hid) return uncard()
  const [vd, vr, vt] = votesOf(L, P.vote, P.shift), w = way(L, show.units, opts()), told = s => { const v = w.value(s); return v === null || show.units === 'lean' ? '' : w.text(v) }, tops = v => show.units === 'all' && v[0] ? [1, 2, 3, 4, 5, 6].map(j => [j, v[j] / v[0]]).sort((a, b) => b[1] - a[1]).filter(q => q[1] > .02).slice(0, 4).map(([j, q]) => `${pct(q * 100, 0)} ${['', 'White', 'Hispanic', 'Black', 'Asian', 'Native', 'Pacific'][j]}`).join(', ') : ''
  if (show.place !== 'p' && !(show.place === 't' && !L.city[i])) {   // the whole county or city, with every district it touches
    const [lists, at] = PLACE[show.place](), l = lists[at[i]], s = a => l.reduce((n, q) => n + a[q], 0), v = sums(w, l), ks = [...new Set(l.flatMap(q => P.mark[q] ? [...P.split.get(q).d] : [P.d[q]]))].filter(Boolean).sort((a, b) => a - b)
    return card({ name: show.place === 'c' ? L.u.counties[at[i]] : L.u.cities[at[i] - 1], sub: voteName(P.vote), d: s(vd), r: s(vr), all: s(vt), pop: s(L.u.pop[0]), va: s(L.u.vap[0]), more: [told(v), tops(v), ks.length === 1 ? `All in district ${esc(title(ks[0]))}` : ks.length ? `In districts ${ks.slice(0, 6).map(k => esc(title(k))).join(', ')}${ks.length > 6 ? ' and more' : ''}` : 'In no district'].filter(Boolean).join('<br>') }, p)
  }
  const x = small ? pieceOf(g) : cut, f = x?.w ?? 1, va = x ? x.v.slice(7) : L.u.vap.map(v => v[i]), k = small && x ? P.of(i, g) : x ? x.k : P.d[i], v = x && byPeople(show.units) && show.base !== 'cvap' ? x.v.slice(show.base === 'pop' ? 0 : 7) : w.need.map(a => a[i])
  card({ name: small && x ? blockName(g) : x ? `Part of ${name(i)}` : name(i), sub: `${voteName(P.vote)}${aside(L, i, P.vote)}${x ? small ? ', this block\u2019s share' : ', this part\u2019s share' : ''}`, d: vd[i] * f, r: vr[i] * f, all: vt[i] * f, pop: x ? x.v[0] : L.u.pop[0][i], va: va[0], more: [told(v), tops(v), k ? `In district ${esc(title(k))}` : 'In no district'].filter(Boolean).join('<br>') }, p)
}
function pickInfo(i, p) { hovering = i; see(i, seenBlock, p ? partOf(i, p)?.k : undefined) }
// The piece of a split precinct under the pointer: its district, its shape, and everyone in it. null for a whole precinct, or where the brush doesn't go piece by piece
export function partOf(i, p, k) {
  if (!P || !(i >= 0) || !P.mark[i] || level === 'block' || level === 'county' || wide(i)) return null; const o = P.split.get(i); k ??= pieceAt(i, p); const s = cutShapes.get(o)?.l.find(x => x.k === k), v = new Array(14).fill(0); let w = 0, n = 0
  o.d.forEach((d, b) => { if (d !== k) return; n++; w += o.w[b]; for (let j = 0; j < 14; j++) v[j] += o.people(b, j) }); return { k, n, of: o.n, w, v, id: s?.f?.id, at: s?.g.coordinates }
}
export { name, blockName, limit }
export const current = () => into

// ---- the bar above the map ----
const VIEWS = [['map', 'Map'], ['statistics', 'Statistics'], ['analyze', 'Analyze'], ['compare', 'Compare'], ['advanced', 'Advanced']]
function bar() {   // the same order as Dave's: menus, paint level, hand, brush, eraser, undo, redo, and the five views at the right
  const tool = (k, t) => `<button class="ic" data-tool="${k}" aria-label="${t}" title="${t}">${icon(k)}</button>`, act = (k, t, keys) => `<button class="ic" data-do="${k}" aria-label="${t}" title="${t} (${keys})">${icon(k)}</button>`
  $('bar').innerHTML = `<button class="mm" data-m="tools">${icon('tools')}Tools</button><button class="mm" data-m="actions">${icon('actions')}Map Actions</button><button class="more" data-m="all">Menu</button><span class="cap">Paint<br>Level</span><button data-m="level" class="lvlm" aria-label="Paint level"></button><div class="set" role="group" aria-label="Paint level"><button data-lvl="county">County</button><button data-lvl="city">City</button><button data-lvl="precinct">Precinct</button><button data-lvl="block" title="Census blocks">Block</button></div><div class="tb" role="group" aria-label="Tool">${tool('move', 'Move the map')}<span class="duo">${tool('paint', 'Paint')}<button data-m="brush" aria-label="Brush size" title="Brush size">\u25BE</button></span>${tool('erase', 'Erase')}${act('undo', 'Undo', 'Ctrl + Z')}${act('redo', 'Redo', 'Ctrl + Shift + Z')}</div><button data-m="goal" class="goal" hidden></button><span class="grow"></span><div class="vw" role="group" aria-label="View">${VIEWS.map(([k, t]) => `<button data-v="${k}">${icon(k)}${t}</button>`).join('')}</div>`
  rail(); marks()
}
const levelMenu = () => DEEP.map(k => ({ t: k[0].toUpperCase() + k.slice(1), on: k === level, off: !may(k), go: () => setLevel(k) }))
function marks() { const m = $('bar').querySelector('.lvlm'); if (m) m.textContent = `${level[0].toUpperCase()}${level.slice(1)} \u25BE`; for (const b of $('bar').querySelectorAll('button')) { const d = b.dataset; if (d.lvl) { b.setAttribute('aria-pressed', d.lvl === level); b.disabled = !may(d.lvl) } if (d.tool) { b.setAttribute('aria-pressed', d.tool === tool); b.disabled = rule === 'once' && d.tool === 'erase' } if (d.v) b.setAttribute('aria-pressed', d.v === view); if (d.do) b.disabled = !(d.do === 'undo' ? undoS : redoS).length } }
// The strip of icons down the left edge. The top ones open panels, one at a time, and the bottom ones do something at once
const PANELS = [['districts', 'Districts'], ['colors', 'Colors'], ['layers', 'Layers'], ['tops', 'Custom Layers'], ['zoom', 'Zoom to a County or City']]
let resting = 'districts', sized = false
function rail() {
  const b = (k, t, on) => `<button data-r="${k}" aria-label="${t}" title="${t}" ${on === undefined ? '' : `aria-pressed="${on}"`}>${icon(k)}</button>`
  $('rail').innerHTML = `<button data-r="hide" aria-label="${tab ? 'Hide the panel' : 'Show the panel'}" title="${tab ? 'Hide the panel' : 'Show the panel'}" class="${tab ? '' : 'flip'}">${icon('hide')}</button><hr>${PANELS.map(([k, t]) => b(k, t, tab === k)).join('')}${b('details', 'Details', !document.body.classList.contains('noright'))}<hr>${b('settings', 'Map Settings')}${b('data', 'Votes for This Map')}${b('export', 'Export')}${b('share', 'Share a Link')}`; $('rail').hidden = false
}
export const tabNow = () => tab
export function turnTo(k) {   // open a panel, or close it with '' for a wider map
  const was = !!tab; tab = k; if (k) resting = k; document.body.classList.toggle('noleft', !k); $('left').hidden = !k; rail(); if (k) ({ districts: list, colors: colorsTab, layers: layersTab, tops: topsTab, zoom: zoomTab })[k](); if (was !== !!k) roomier()
}
export function fold(v = !document.body.classList.contains('noright')) { document.body.classList.toggle('noright', v); const f = $('fold'); f.innerHTML = icon(v ? 'left' : 'right'); f.setAttribute('aria-label', v ? 'Show the details' : 'Hide the details'); f.title = f.getAttribute('aria-label'); if (P) rail(); roomier() }
const roomier = () => { if (!P) return; const home = Math.abs(sm.map.getZoom() - sm.homeZoom()) < .05; requestAnimationFrame(() => { sm.map.resize(); if (home) sm.goHome(0) }) }   // a map he hasn't zoomed fills its new room
$('rail').addEventListener('click', e => {
  const b = e.target.closest('button'), k = b?.dataset.r; if (!k) return; if (k === 'hide') turnTo(tab ? '' : resting); else if (PANELS.some(p => p[0] === k)) turnTo(tab === k ? '' : k); else if (k === 'details') fold(); else if (k === 'share') link()
  else { if (b.getAttribute('aria-expanded') === 'true') return shut(); if (k === 'settings') return prefs('draw'); open(b, k === 'data' ? voteMenu() : exportsMenu(), true); if (e.detail === 0) enter() }
})
$('fold').onclick = () => fold()
let held; $('bar').addEventListener('pointerdown', e => { const b = e.target.closest('[data-tool=move]'); if (b && e.pointerType !== 'mouse') { held = performance.now(); sm.controls.borrowed = true } })
addEventListener('pointerup', () => { if (held && sm.controls) { sm.controls.borrowed = false; cursor() } })
$('bar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset
  if (d.lvl) setLevel(d.lvl); else if (d.tool) { if (held && performance.now() - held > 350) { held = 0; return } held = 0; setTool(d.tool) } else if (d.do) d.do === 'undo' ? undo() : redo(); else if (d.v) setView(d.v)
  else if (d.m === 'goal') import('./play.js').then(p => p.toggle()); else if (d.m) { if (b.getAttribute('aria-expanded') === 'true') return shut(); open(b, { tools: toolsMenu, actions: actionsMenu, brush: brushMenu, level: levelMenu, all: () => [...(innerWidth <= 640 ? [{ t: 'Redo', off: !redoS.length, go: redo }] : []), ...VIEWS.map(([k, t], i) => ({ t, cut: !i && innerWidth <= 640, on: view === k, go: () => setView(k) })), ...toolsMenu().map((r, i) => i ? r : { ...r, cut: true }), ...actionsMenu().map((r, i) => i ? r : { ...r, cut: true })] }[d.m]()); if (e.detail === 0) enter() }
})
const brushMenu = () => [[1, level === 'block' ? 'One block' : 'One precinct'], [2, 'Small'], [3, 'Medium'], [4, 'Large'], [5, 'Box']].map(([n, t]) => ({ t, on: brush === n, go: () => { brush = n; if (tool === 'move') setTool('paint') } }))
const zoomTo = l => { const b = [1e9, 1e9, -1e9, -1e9], shape = i => { if (i < L.n) return L.shape(i); const o = P.split.get(L.bk.of(i - L.n)); return shapeOf(o.t, i - L.n - o.first) }; for (const i of l) for (const p of i < L.n && l.length > 400 ? [] : shape(i)) for (const [x, y] of p[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) } if (l.length > 400) for (const i of l) if (i < L.n) L.box(i, b); setView('map'); sm.set('extra', { type: 'FeatureCollection', features: l.slice(0, 3000).map(i => ({ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: shape(i) } })) }); setTimeout(() => sm.set('extra'), 5000); sm.map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 90, maxZoom: l.some(i => i >= L.n) ? 16 : 13, duration: 700, bearing: sm.map.getBearing(), pitch: sm.map.getPitch() }) }
let step = {}; const next = (k, l, words, none) => { if (!l.length) return say(none); step[k] = ((step[k] ?? -1) + 1) % l.length; zoomTo(l[step[k]]); say(`${words(step[k])} (${step[k] + 1} of ${l.length})`) }
const groupsOf = l => { const s = new Set(l), o = [], by = []; while (s.size) { const q = [s.values().next().value]; s.delete(q[0]); for (const i of q) for (let z = P.beside(i, by); z--;) if (s.delete(by[z])) q.push(by[z]); o.push(q) } return o.sort((a, b) => b.length - a.length) }
export const findLoose = () => next('loose', groupsOf(P.check().loose), () => 'No district yet', 'Every precinct is in a district')
export const findBroken = () => { const b = P.check().broken.flatMap(([k, c]) => c.map(q => [k, q])); next('broken', b.map(x => x[1]), i => `A piece of ${title(b[i][0])}`, 'Every district is in one piece') }
const toolsMenu = () => [{ t: 'Zoom to This District', off: !P.t[into]?.num, go: () => zoomTo(P.spots(into)) }, { t: 'Find Unassigned', cut: true, go: findLoose }, { t: 'Find Non-contiguous', go: findBroken }, { t: 'Find Split Precincts', s: P.split.size ? num(P.split.size) : '', go: findSplit }, ...(P.split.size ? [{ t: 'Rejoin Split Precincts\u2026', go: joinAll }] : []), { t: 'Reassign Strays\u2026', go: strays }, { t: 'Name or Color a District\u2026', cut: true, go: () => rename(into) }, { t: 'Empty This District', off: locked(into), go: () => apply(g => { for (const i of P.spots(into)) g(i, 0) }) }, { t: 'Fill All Unassigned Here', go: () => apply(g => { for (const i of P.spots(0)) g(i, into) }) }, { t: 'Landmarks\u2026', cut: true, go: () => kit('pins')() }, { t: 'Custom Layers\u2026', s: M.tops?.length ? String(M.tops.length) : 'trace another map', go: () => turnTo('tops') }]
export const findSplit = () => { const l = [...P.split.values()].sort((a, b) => a.u - b.u); next('split', l.map(o => [o.u]), i => `${name(l[i].u)}: ${[...new Set(l[i].d)].map(title).join(' and ')}`, 'No precinct is split') }
function joinAll() { const n = P.split.size, d = dialog(`<h2>Rejoin split precincts</h2><p>${many(n)} ${n === 1 ? 'is' : 'are'} split. Give each one back to the district that has most of its people? You can undo this.</p><div class="row"><button class="go1" id="k">Rejoin</button><button data-x>Cancel</button></div>`); d.querySelector('#k').onclick = () => { d.close(); say(`Rejoined ${many(rejoin([...P.split.keys()]))}`) } }
function strays() { const s = P.check().strays; if (!s.length) return say('No strays'); const d = dialog(`<h2>Reassign strays</h2><p>${many(s.length)} ${s.length === 1 ? 'sits' : 'sit'} inside another district. Give ${s.length === 1 ? 'it' : 'them'} to the district around?</p><div class="row"><button class="go1" id="k">Reassign</button><button data-x>Cancel</button></div>`); d.querySelector('#k').onclick = () => { d.close(); say(`Reassigned ${tellOf(apply(g => { for (const [i, k] of s) g(i, k) }))}`) } }
export function nameMap() { const d = dialog(`<h2>Rename</h2><label>Name<input id="v" maxlength="60" value="${esc(M.name)}"></label><div class="row"><button class="go1" id="k">Save</button><button data-x>Cancel</button></div>`); d.querySelector('#k').onclick = () => { M.name = d.querySelector('#v').value.trim() || M.name; d.close(); soon(); repaint() } }
const actionsMenu = () => [{ t: M.lock ? 'Unlock Map' : 'Lock Map', go: () => { M.lock = !M.lock; list(); soon(); say(M.lock ? 'Nothing can change until you unlock it' : 'Unlocked') } }, { t: 'Rename Map\u2026', go: nameMap }, { t: 'Notes and Labels\u2026', go: async () => (await import('./mymaps.js')).about(M, () => { $('bSource').textContent = `Drawing: ${M.name}` }) }, { t: 'Templates\u2026', go: async () => (await import('./mymaps.js')).templates() }, { t: 'Make a Copy', go: async () => { await store(); M = { ...JSON.parse(JSON.stringify(M)), id: Math.random().toString(36).slice(2, 9), name: (M.name.slice(0, 55) + ' copy'), created: Date.now() }; since = 0; known = new Set(); if (M.ch) { delete M.ch; delete M.medal; delete M.rank; (await import('./play.js')).detach() } S.draw = M; await store(); repaint(); say('Working on the copy') } }, { t: 'Earlier Versions\u2026', go: () => kit('past')() }, { t: 'Share a Link', cut: true, go: link }, ...exportsMenu(), { t: 'New Map\u2026', cut: true, go: () => startDraw({ ask: true }) }, { t: 'Save and Close', go: () => leaveDraw(true) }]
const exportsMenu = () => [{ t: 'Export Precinct Assignment', s: 'opens in Dave\u2019s', go: () => save(`${M.name}.csv`, 'GEOID20,District\n' + L.u.ids.flatMap((k, i) => { const o = P.split.get(i); return o ? Array.from(o.d, (v, b) => `${o.id(b)},${v ? csv(title(v)) : ''}`) : `${k},${P.d[i] ? csv(title(P.d[i])) : ''}` }).join('\n') + '\n', 'text/csv') }, { t: 'Export Block Assignment', s: 'every census block', go: blockFile }, { t: 'Export District Data', s: 'one row each', go: dataFile }, { t: 'Export Every Score', s: 'one sheet', go: async () => (await import('./files.js')).scores() }, { t: 'Export Precinct Numbers', s: 'people and votes', go: async () => (await import('./files.js')).precincts() }, { t: 'Export District Shapes', s: 'GeoJSON', go: shapesFile }, { t: 'Export Picture', go: async () => save(`${M.name}.png`, await sm.picture()) }]
const csv = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v
function dataFile() { const v = P.pvi(); save(`${M.name} data.csv`, [`District,People,Off ideal %,${duo.D[1]},${duo.R[1]},${S.set.two === 'all' ? 'Margin' : 'Two-party margin'} (${duo.D[0]} +),White VAP %,Hispanic VAP %,Black VAP %,Asian VAP %,Reock,Polsby-Popper,Counties split,PVI (D +),Highest point ft,Lowest point ft,Average height ft,Average slope degrees`, ...P.t.slice(1).map((x, i) => [csv(title(i + 1)), x.pop, (x.off * 100).toFixed(2), Math.round(x.dem), Math.round(x.rep), x.m.toFixed(2), ...[1, 2, 3, 4].map(g => (x.vap[g] / (x.vap[0] || 1) * 100).toFixed(1)), x.reock.toFixed(4), x.polsby.toFixed(4), x.split, v?.[i + 1]?.toFixed(1) ?? '', ...(x.num ? [x.hi, x.lo, Math.round(x.lift), x.steep.toFixed(1)] : ['', '', '', ''])].join()), ...(recent(P.vote) ? [`"${CREDIT.data}"`] : [])].join('\n') + '\n', 'text/csv') }
// Every district as one shape. With split precincts in it, the full-detail block borders are used throughout, so the pieces fit exactly.
async function districtShapes(tell) {
  const d = P.d; if (!P.split.size) { const t = trace(L.t, u => d[u] - 1, P.n); return k => shapeOf(t, k - 1) }
  const bk = await blocks(L), rim = new Set(); for (let i = 0; i < L.n; i++) if (P.mark[i] || L.edge[i] || L.near[i].some(j => P.mark[j] || d[j] !== d[i])) rim.add(bk.file[i]); const off = [0], x = [], y = [], right = [], left = []; let done = 0
  for (const c of rim) {
    const t = await bk.want(c), who = f => P.of(t.units[t.unit[f]], t.first + f) - 1; for (let a = 0; a < t.right.length; a++) { const g = t.first + t.right[a], l = t.left[a], h = l < -1 ? -2 - l : -1; if (h >= 0 && h < g && rim.has(bk.chunkOf(h))) continue; const r = who(t.right[a]), q = l >= 0 ? who(l) : h < 0 ? -1 : P.of(bk.of(h), h) - 1; if (r === q) continue; for (let i = t.off[a]; i < t.off[a + 1]; i++) { x.push(t.x[i]); y.push(t.y[i]) } off.push(x.length); right.push(r); left.push(q) }
    tell?.(++done, rim.size)
  }
  const t = trace({ off, x, y, right, left }, v => v, P.n); return k => shapeOf(t, k - 1)
}
async function shapesFile() { try { const f = await districtShapes((n, of) => n % 8 === 0 && say(`Joining shapes, ${n} of ${of}`, true)); save(`${M.name}.geojson`, JSON.stringify({ type: 'FeatureCollection', ...(recent(P.vote) ? { credit: CREDIT.data } : {}), features: P.t.map((x, k) => k && x.num && { type: 'Feature', properties: { DISTRICT: title(k), POPULATION: x.pop, DEM: Math.round(x.dem), REP: Math.round(x.rep) }, geometry: { type: 'MultiPolygon', coordinates: f(k) } }).filter(Boolean) }), 'application/geo+json') } catch { say('Splits need the internet the first time they\u2019re exported') } }
async function blockFile() {   // the kind of file states ask for: all blocks, one district each
  try { say('Listing every block', true); const ids = await numbers(L), bk = L.bk, p2 = (v, n) => String(v).padStart(n, '0'), rows = ['GEOID20,District']; for (const l of bk.chunks) for (const u of l) { const co = L.u.ids[u].slice(0, 5); for (let g = bk.first[u], e = g + bk.per[u]; g < e; g++) { const k = P.of(u, g); rows.push(`${co}${p2(ids.tract[g], 6)}${p2(ids.block[g], 4)},${k ? csv(title(k)) : ''}`) } } save(`${M.name} blocks.csv`, rows.join('\n') + '\n', 'text/csv') } catch { say('That needs the internet the first time') }
}

// ---- links and files ----
const b64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '') }
const pipe = async (b, T) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer())
async function link() {
  const cut = [...P.split.values()], tail = JSON.stringify(cut.map(o => [o.u, ...rle(o.d)])), raw = cut.length ? new Uint8Array([...new Uint8Array(P.d), ...new TextEncoder().encode(tail)]) : new Uint8Array(P.d), z = await pipe(raw, new CompressionStream('deflate-raw')), u = `${location.origin}${location.pathname}#m=${cut.length ? 2 : 1}.${L.st}.${M.level}.${P.n}.${encodeURIComponent(M.name).replace(/\./g, '%2E')}.${b64(z)}`
  if (u.length > 16000) return dialog(`<h2>This one is too big for a link</h2><p>${STATES[L.st]} has ${num(L.n)} precincts. Send the Precinct Assignment file instead. It opens here and in Dave\u2019s.</p><div class="row"><button data-x>OK</button></div>`); copy(u)
}
export async function fromLink(s) {
  const [v, st, lv, n, nm, z] = s.split('.'); if (!['1', '2'].includes(v) || !SEATS[st] || !LEVEL[lv]) throw Error('This link is from another version, or part of it is missing.')
  const X = await land(st), all = await pipe(Uint8Array.from(atob(z.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')), a = all.subarray(0, X.n), m = () => record(decodeURIComponent(nm).slice(0, 60), st, lv, +n, [...a], X.n); if (a.length !== X.n || v === '1' && all.length !== X.n || +n < 2 || +n > 250 || a.some(k => k > +n)) throw Error('Part of this link is missing.')
  if (v === '1') return m(); let cut; try { cut = JSON.parse(new TextDecoder().decode(all.subarray(X.n))) } catch { throw Error('Part of this link is missing.') } return { ...m(), b: Object.fromEntries(cut.map(([u, ...r]) => [u, r])) }
}
export async function read(text, j, fname) {
  const nm = fname.replace(/\.[^.]*$/, '').slice(0, 60), level = (st, n) => n === SEATS[st] ? 'congress' : 'other'
  if (j?.type === 'FeatureCollection') {
    const f = j.features.filter(x => /Polygon/.test(x.geometry?.type)); if (!f.length) throw Error('There are no district shapes in it.')
    const p = f.map(x => x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates), [cx, cy] = p[0][0][0][0], cand = []; const c = await (await import('./model.js')).load('data/counties.json'), g = sm.feature(c, c.objects.states).features.find(s => FIPS[String(s.id).padStart(2, '0')] && (s.geometry.type === 'Polygon' ? [s.geometry.coordinates] : s.geometry.coordinates).some(q => within(q, cx + (sm.spot(f[0].geometry)[0] - cx), cy + (sm.spot(f[0].geometry)[1] - cy)))); void cand
    if (!g) throw Error('The shapes aren\u2019t in a US state.'); const st = FIPS[String(g.id).padStart(2, '0')], X = await land(st); const key = Object.keys(f[0].properties ?? {}).find(k => /^(district|id|name|label|districtn|cd\d*|dist.*)$/i.test(k)), label = f.map((x, i) => String(x.properties?.[key] ?? i + 1)), names = [...new Set(label)], ns = names.every(x => /^\d+$/.test(x) && +x > 0 && +x <= names.length)
    const a = Array.from({ length: X.n }, (_, i) => { const [x, y] = X.at(i), k = p.findIndex(q => q.some(r => within(r, x, y))); return k < 0 ? 0 : ns ? +label[k] : names.indexOf(label[k]) + 1 }), m = record(nm, st, level(st, names.length), names.length, a); if (!ns) m.names = Object.fromEntries(names.map((x, i) => [i + 1, x])); return m
  }
  if (j) throw Error('It isn\u2019t a kind of map file WarPig knows.')
  const rows = []; for (const l of text.split(/\r?\n/)) { const c = l.split(/[,|\t]/).map(x => x.trim().replace(/^"|"$/g, '')); if (/^\d{5}[\w./-]{4,10}$/.test(c[0]) && c.length > 1) rows.push(c) }   // Ohio's, Maryland's and many others' precinct IDs have letters or dashes in them
  if (!rows.length) throw Error('It has no precinct IDs in its first column.')
  const fix = k => !/^\d+$/.test(k) ? k : [9, 10, 14].includes(k.length) && !FIPS[k.slice(0, 2)] || k.length === 10 && !k.startsWith('23') || k.length === 14 ? '0' + k : k, count = {}; for (const r of rows) { r[0] = fix(r[0]); const s = FIPS[r[0].slice(0, 2)]; if (s) count[s] = (count[s] ?? 0) + 1 }
  const st = Object.keys(count).sort((a, b) => count[b] - count[a])[0]; if (!st) throw Error('Its IDs aren\u2019t from a US state.'); const X = await land(st)
  const parts = new Map(), vals = new Map(), small = new Map(); let odd = 0, left = 0; for (const [k, raw] of rows) { const v = raw.replace(/^0+(?=\d)/, ''); if (!v || v === '0' || /^ZZ/.test(v)) { if (X.index.has(k)) left++; continue } if (X.index.has(k)) vals.set(X.index.get(k), v); else if (/^\d{15}$/.test(k)) small.set(+k, v); else odd++ }
  if (small.size) {   // census blocks: whole precincts wherever they all agree, split ones where they don't
    say('Matching census blocks', true); const at = whole(X, await numbers(X).catch(() => { throw Error('It lists census blocks, and WarPig needs the internet the first time to place them.') })), by = new Map(); for (const [k, v] of small) { const g = at.get(k); if (g === undefined) { odd++; continue } const w = X.bk.of(g); (by.get(w) ?? by.set(w, new Array(X.bk.per[w]).fill('')).get(w))[g - X.bk.first[w]] = v }
    for (const [w, l] of by) { const base = vals.get(w); if (base !== undefined) l.forEach((v, i) => { l[i] = v || base }); if (l.every(v => v === l[0])) { if (l[0]) vals.set(w, l[0]) } else { const c = {}; for (const v of l) if (v) c[v] = (c[v] ?? 0) + 1; vals.set(w, Object.keys(c).sort((a, b) => c[b] - c[a])[0]); parts.set(w, l) } }
  }
  if (!vals.size) throw Error(`None of its IDs match the ${STATES[st]} precincts here.`)
  const u = [...new Set([...vals.values(), ...[...parts.values()].flat().filter(Boolean)])], numeric = u.every(x => /^\d+$/.test(x)), top = numeric ? Math.max(...u.map(Number)) : u.length, names = numeric ? null : u.sort(), a = new Array(X.n).fill(0), no = v => v ? numeric ? +v : names.indexOf(v) + 1 : 0; for (const [i, v] of vals) a[i] = no(v)
  if (top > 250) throw Error('It has more than 250 districts.'); const m = record(nm, st, level(st, top), Math.max(2, top), a); if (parts.size) m.b = Object.fromEntries([...parts].map(([w, l]) => [w, rle(l.map(no))])); if (names) m.names = Object.fromEntries(names.map((x, i) => [i + 1, x]))
  const miss = X.n - vals.size; void left; if (parts.size || odd || miss) m.message = [parts.size && `${many(parts.size)} came in split, block by block. Find Split Precincts, in Tools, steps through ${parts.size === 1 ? 'it' : 'them'}.`, miss && `${many(miss)} had no district in the file.`, odd && `${num(odd)} IDs weren\u2019t recognized.`].filter(Boolean).join(' ')
  return m
}

// ---- the other four views ----
export const NAMES = { proportionality: 'Proportionality', competitiveness: 'Competitiveness', minority: 'Minority', compactness: 'Compactness', splitting: 'Splitting' }
export const meters = (s, r) => Object.entries(NAMES).map(([k, n]) => `<div class="meter"><label>${word(k, n)}</label><span>${s ? `<b style="width:${s[k]}%"></b>` : ''}${r ? `<u style="left:calc(${r[k]}% - 1px)"></u>` : ''}</span><i>${s ? s[k] : '\u2013'}</i></div>`).join('')
export const radar = l => { const at = (v, i) => { const t = i * 2 * Math.PI / 5 - Math.PI / 2; return `${(130 + v * Math.cos(t)).toFixed(1)},${(112 + v * Math.sin(t)).toFixed(1)}` }, K = Object.keys(NAMES); return `<svg viewBox="0 0 260 220" style="width:100%;max-width:340px" role="img" aria-label="Radar chart of the five ratings">${[20, 40, 60, 80].map(v => `<polygon points="${K.map((_, i) => at(v, i)).join(' ')}" fill="none" stroke="var(--grid)"/>`).join('')}${l.filter(x => x.s).map(({ s, c, f }) => `<polygon points="${K.map((k, i) => at(s[k] * .8, i)).join(' ')}" fill="${f}" stroke="${c}" stroke-width="2"/>`).join('')}${K.map((k, i) => { const [x, y] = at(94, i).split(','); return `<text x="${x}" y="${y}" fill="var(--label)" font-size="11" text-anchor="middle">${NAMES[k]}</text>` }).join('')}</svg>` }
let sort = [0, 1]
const shy = f => (...a) => rule === 'veil' || rule === 'eye' && f === compareRows ? [{ html: HIDDEN[rule], tag: 'p' }] : f(...a)
export function setView(v) {
  if (HIDDEN[rule] && v !== 'map') { say(HIDDEN[rule]); v = 'map' }
  view = v; marks(); if (v === 'compare' && !cmp) comparing().then(() => { if (P && view === v) setView(v) }); const b = $('view'); b.hidden = v === 'map'; if (v === 'map') return; const top = b.scrollTop; b.innerHTML = { statistics, analyze, compare, advanced }[v]() + (recent(P.vote) ? `<p class="dim">${CREDIT.study}</p>` : ''); b.scrollTop = top
}
$('view').addEventListener('click', e => { const s = e.target.closest('[data-sort]'), f = e.target.closest('[data-f]'); if (s) { const i = +s.dataset.sort; sort = [i, sort[0] === i ? -sort[1] : 1]; setView('statistics') } if (f) ({ law: async () => { setView('map'); (await import('./law.js')).open() }, loose: findLoose, broken: findBroken, strays, csv: dataFile, words: async () => (await import('./words.js')).glossary() })[f.dataset.f]?.(); cmp?.click(e) })
$('view').addEventListener('change', async e => { cmp?.change(e); if (e.target.id === 'stbase') { show.base = e.target.value; color(); soon(); setView('statistics') } if (e.target.id === 'eigrp') { eig = e.target.value; setView('advanced') } })
function statistics() {
  const lists = L.u.cvap?.map(a => P.tally(a)), cz = show.base === 'cvap' && lists, who = k => cz ? lists.map(a => a[k]) : P.t[k][show.base === 'pop' ? 'tot' : 'vap'], whole1 = [...Array(7).keys()].map(g => P.t.reduce((s, _, k) => s + who(k)[g], 0)), v = P.pvi(), feet = n => `${num(n)} ft`, cols = ['District', 'People', 'Off ideal', voteName(P.vote), 'PVI', 'White', 'Hispanic', 'Black', 'Asian', 'Reock', 'Polsby', 'Splits', 'Highest point', 'Avg. height', 'Avg. slope'], rows = P.t.slice(1).map((x, i) => [i + 1, x.pop, x.off, x.m, v?.[i + 1] ?? 0, ...[1, 2, 3, 4].map(g => { const v = who(i + 1); return v[g] / (v[0] || 1) }), x.reock, x.polsby, x.split, x.num ? x.hi : 0, x.lift, x.steep]).sort((a, b) => (a[sort[0]] - b[sort[0]]) * sort[1])
  const w = P.statewide(), sh = g => pct(whole1[g] / whole1[0] * 100)
  return `<div class="top"><h2>Statistics</h2><label class="inl">Groups count<select id="stbase">${BASES.filter(b => b[0] !== 'cvap' || lists).map(([k, n]) => `<option value="${k}" ${k === show.base ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button data-f="csv">Save as CSV</button><button data-f="words">Glossary</button></div><div class="scroll"><table><tr>${cols.map((c, i) => `<th><button data-sort="${i}">${c}</button></th>`).join('')}</tr>${rows.map(r => `<tr><td>${esc(title(r[0]))}<td>${num(r[1])}<td class="${Math.abs(r[2]) > limit() / 2 ? 'warn' : ''}">${signed(r[2] * 100, 2)}%<td class="${r[3] > 0 ? 'D' : 'R'}">${lead(r[3])}<td class="${r[4] > 0 ? 'D' : 'R'}">${v ? pviText(r[4]) : '\u2013'}${[5, 6, 7, 8].map(i => `<td>${pct(r[i] * 100)}`).join('')}<td>${r[9].toFixed(3)}<td>${r[10].toFixed(3)}<td>${r[11]}<td>${feet(r[12])}<td>${feet(r[13])}<td>${r[14].toFixed(1)}\u00B0</tr>`).join('')}<tr><th>State<th>${num(P.total)}<th><th class="${w.v > .5 ? 'D' : 'R'}">${lead(w.v * 200 - 100)}<th>${pviOf([...Array(L.n).keys()])}<th>${sh(1)}<th>${sh(2)}<th>${sh(3)}<th>${sh(4)}<th><th><th>${ground([...Array(L.n).keys()]).filter((_, i) => i !== 1).map(x => `<th>${x[1]}`).join('')}</tr></table></div><p class="dim">${{ vap: 'Group shares are of voting-age people in the 2020 census.', cvap: 'Group shares are of voting-age citizens, from the Census Bureau\u2019s 2020 to 2024 estimates. Estimates for one precinct can be rough.', pop: 'Group shares are of everyone in the 2020 census.' }[show.base]} Black, Asian, Native and Pacific count anyone who marked that group, alone or with another, so shares overlap. Shape scores are measured the way Dave\u2019s measures them. PVI compares the 2016 and 2020 presidential votes with the whole country\u2019s, the way Dave\u2019s does. Heights come from terrain data and can be off by 30 feet or so at a sharp peak.</p>`
}
export const check = () => P.check()
// The tour starts with the map and both panels in view
export async function ready4tour() { setView('map'); if (tab !== 'districts') turnTo('districts'); if (document.body.classList.contains('noright')) fold(false); await new Promise(r => setTimeout(r, 60)) }
function analyze() {
  const c = P.check(), s = P.scores(), ok = (y, t, more = '') => `<li><span class="${y ? 'ok' : 'warn'}">${y ? '\u2713' : '\u2717'}</span><span>${t}</span>${more}</li>`, sp = P.splits()
  return `<h2>Analyze</h2><div class="two"><div><h3 style="margin-top:0">Requirements</h3><ul class="chk">${ok(!c.loose.length, c.loose.length ? `Incomplete: ${tellOf(c.loose)} left` : 'Complete', c.loose.length ? '<button data-f="loose">Show me</button>' : '')}${ok(!c.broken.length, c.broken.length ? `In pieces: ${c.broken.map(x => esc(title(x[0]))).join(', ')}` : 'Contiguous', c.broken.length ? '<button data-f="broken">Show me</button>' : '')}${ok(!c.holes.length, c.holes.length ? `Inside another district: ${c.holes.map(x => esc(title(x))).join(', ')}` : 'Free of holes')}${ok(c.range <= limit() && !c.empty, `Population range ${pct(c.range * 100, 2)} (needs ${pct(limit() * 100, M.level === 'congress' ? 2 : 0)} or less)`)}</ul><p class="dim">${L.u.counties.length < 2 ? '' : `${sp.n} split ${L.st === 'PR' ? 'municipios' : 'counties'}, in ${sp.pieces} pieces. `}${P.split.size ? `${many(P.split.size)} split into blocks.` : 'No precincts are split.'}</p>${M.ch ? '' : `<button data-f="law">Check ${STATES[L.st]}\u2019s Rules</button>`}</div><div><h3 style="margin-top:0">Five ratings</h3>${meters(s, real?.scores)}<p class="dim">${s ? '' : 'Ratings appear once every district has voters. '}${real?.scores ? 'The copper mark is today\u2019s real map. ' : ''}From ${voteSaid(L, P.vote)} votes, with the formulas Dave\u2019s publishes. A rating compares maps of one state, and it isn\u2019t a verdict.</p></div><div class="wide"><h3 style="margin-top:0">Minority representation</h3>${minorityTable()}</div><div>${radar([{ s: real?.scores, c: '#d9a066', f: 'none' }, { s, c: 'var(--ink)', f: 'var(--haze)' }])}</div></div>`
}
function minorityTable() { const m = Score.minority(shares(P.statewide().vap), P.t.slice(1).map(x => shares(x.vap))), h = ['35\u201340', '40\u201345', '45\u201350', '50\u201355', '55\u201360', '60+']; return `<div class="scroll"><table><tr><th>Districts at<th>${h.join('%<th>')}%<th>In proportion</tr>${GN.map(([k, n]) => { const r = m.table[k]; return r ? `<tr><td>${n}${r.counts.map(x => `<td>${x || ''}`).join('')}<td>${r.proportional}</tr>` : '' }).join('')}</table></div><p class="dim">Share of voting-age people. This can\u2019t say whether a district meets the Voting Rights Act.</p>` }
let eig = 'black'
let cmp = null; const comparing = async () => { cmp ??= await import('./compare.js'); await cmp.ready(); return cmp }
const compareRows = () => cmp ? cmp.rows() : [{ t: 'Compare Maps', go: () => setView('compare') }], compare = () => { if (cmp) return cmp.html(); return '<h2>Compare</h2><p class="dim">Looking for your maps\u2026</p>' }
export const compareMenu = (...a) => shy(compareRows)(...a), shiftMenu = (...a) => shy(shiftRows)(...a), voteMenu = (...a) => shy(voteRows)(...a), viewing = () => view, stored = () => store()
const plot = (inner, xl, yl) => `<svg viewBox="0 0 330 250" style="width:100%;max-width:460px"><g transform="translate(40 10)"><rect width="280" height="200" fill="var(--chart)" stroke="var(--grid)"/><path d="M140 0V200M0 100H280" stroke="var(--grid)" stroke-dasharray="3 3"/>${inner}<g fill="var(--soft)" font-size="11"><text x="140" y="232" text-anchor="middle">${xl}</text><text transform="translate(-28 100) rotate(-90)" text-anchor="middle">${yl}</text>${[0, 50, 100].map(v => `<text x="-5" y="${204 - v * 2}" text-anchor="end">${v}</text>`).join('')}</g></g></svg>`
function advanced() {
  const d = P.t.slice(1); if (d.some(x => !(x.dem + x.rep))) return '<h2>Advanced</h2><p>These appear once every district has voters.</p>'
  const w = P.statewide().v, s = d.map(x => x.dem / (x.dem + x.rep)), q = Score.partisan(w, s), rk = Score.rankVotes(s), line = (c, col) => `<path fill="none" stroke="${col}" stroke-width="2" d="${c.map((p, i) => `${i ? 'L' : 'M'}${((p.v - .25) / .5 * 280).toFixed(1)} ${(200 - p.s * 200).toFixed(1)}`).join('')}"/>`
  const f = (v, k = 100, u = '%') => v === undefined || !isFinite(v) ? '<td>\u2013' : `<td>${signed(v * k, 2).replace('+', '')}${u}<small class="${v > 0 ? 'R' : 'D'}">${Math.abs(v * k) < .005 ? 'even' : `favors ${duo[v > 0 ? 'R' : 'D'][2]}`}</small>`, g = v => `<td>${v === undefined || !isFinite(v) ? '\u2013' : v.toFixed(2)}`
  const wasted = d.reduce((a, x) => { const t = x.dem + x.rep, h = t / 2; return x.dem > x.rep ? [a[0] + x.dem - h, a[1] + x.rep, a[2] + t] : [a[0] + x.dem, a[1] + x.rep - h, a[2] + t] }, [0, 0, 0]), eg = (wasted[0] - wasted[1]) / wasted[2]
  const pts = [], V = votesOf(L, P.vote, 0); for (let i = 0; i < L.n; i++) { const t = L.u.vap[0][i], z = V[0][i] + V[1][i]; if (t > 50 && z > 50) pts.push({ x: eig === 'minority' ? 1 - L.u.vap[1][i] / t : L.u.vap[{ hispanic: 2, black: 3, asian: 4, native: 5, pacific: 6 }[eig]][i] / t, y: V[0][i] / z }) } const e = Score.demographicVoting(pts), dots = pts.length > 3000 ? pts.filter((_, i) => i % Math.ceil(pts.length / 3000) === 0) : pts, Y = x => 200 - Math.max(0, Math.min(1, e.slope * x + e.intercept)) * 200
  return `<h2>Advanced</h2><div class="two"><div><h3>${word('curve', 'Seats and votes')}</h3>${plot(line(q.curveR, 'var(--rt)') + line(q.curveD, 'var(--dt)') + `<circle cx="${(w - .25) / .5 * 280}" cy="${200 - q.seatShare * 200}" r="4" fill="var(--ink)"/>`, 'Party\u2019s share of votes, 25% to 75%', 'Share of seats')}<p class="dim">Blue is ${duo.D[1]}, red is ${duo.R[1]}. The dot is this map now.</p></div><div><h3>${word('rank', 'Rank and votes')}</h3>${plot(rk.map(p => `<circle cx="${p.rank * 280}" cy="${200 - p.share * 200}" r="3.5" fill="${p.share > .5 ? 'var(--dt)' : 'var(--rt)'}"/>`).join(''), `Districts, least to most ${duo.D[1]}`, `${duo.D[1]} share`)}</div><div class="scroll"><h3>Bias</h3><table>${[[word('egap', 'Efficiency gap'), f(q.efficiencyGap)], [word('egap2', 'Efficiency gap, counted votes'), f(eg)], [word('mm', 'Mean\u2013median'), f(q.meanMedian)], [word('decl', 'Declination'), f(q.declination, 1, '\u00B0')], [word('sbias', 'Seats bias'), f(q.seatsBias)], [word('vbias', 'Votes bias'), f(q.votesBias)], [word('gbias', 'Geometric seats bias'), f(q.geometricBias)], [word('sym', 'Global symmetry'), f(q.symmetry)], [word('prop', 'Proportional'), f(q.proportional)], [word('tbias', 'Turnout bias'), f(q.turnoutBias)], [word('lop', 'Lopsided outcomes'), f(q.lopsided)], [word('gamma', 'Gamma'), f(q.gamma)]].map(([n, v]) => `<tr><td>${n}${v}</tr>`).join('')}</table></div><div class="scroll"><h3>Responsiveness</h3><table>${[[word('resp', 'Responsiveness'), q.responsiveness], [word('bonus', 'Winner\u2019s bonus'), q.winnersBonus], [word('inverse', 'Minimal inverse'), q.minimalInverse], [word('rd', 'Responsive districts'), q.responsiveDistricts], [word('likely', `Likely ${duo.D[1]} seats`), q.likelySeats], [word('proportionality', 'Seats in proportion to votes'), q.proportionalSeats], [word('comp', 'Competitive, 45% to 55%'), q.competitiveCount]].map(([n, v]) => `<tr><td>${n}${g(v)}</tr>`).join('')}</table></div><div><h3>${word('rpv', 'How groups voted')}</h3><select id="eigrp" aria-label="Group" style="max-width:220px">${GN.map(([k, n]) => `<option value="${k}" ${k === eig ? 'selected' : ''}>${n}</option>`).join('')}</select>${plot(dots.map(p => `<circle cx="${(p.x * 280).toFixed(1)}" cy="${(200 - p.y * 200).toFixed(1)}" r="1.4" fill="#d9a066" opacity=".45"/>`).join('') + `<path d="M0 ${Y(0)}L280 ${Y(1)}" stroke="var(--ink)" stroke-width="2"/>`, 'Group\u2019s share of voting-age people', `${duo.D[1]} share`)}<p class="dim">The straight line reaches ${pct(Math.max(0, Math.min(1, e.support)) * 100, 0)} at 100%, give or take ${pct(e.error * 200, 1)}. It explains ${pct(e.r2 * 100, 0)} of the variation. Courts ask for more than this.</p></div></div>`
}
const slideBy = n => { P.shift = Math.round(Math.max(-60, Math.min(60, n)) * 100) / 100; today(); P.count(); refresh(); soon() }
function shiftRows() {
  const both = 'display:inline-block;width:auto;min-height:44px;border:0', real0 = () => { const s = P.shift; P.shift = 0; P.count(); const v = P.statewide().v * 200 - 100, m = P.t.slice(1).map(x => x.m).sort((a, b) => a - b); P.shift = s; P.count(); return [v, m] }
  const tip = () => { const [, m] = real0(), d = m.filter(x => x > 0).length, n = Math.floor(m.length / 2) + 1; return d >= n ? m[m.length - n] : m[n - 1] }
  return [...[1, 5, 15].map(n => ({ html: `<span>Shift ${n}</span><span><button data-p="1" style="${both}" class="D">${duo.D[0]} +${n}</button><button data-p="-1" style="${both}" class="R">${duo.R[0]} +${n}</button></span>`, tag: 'div', bind: e => { e.className = 'two2'; e.onclick = v => { const p = v.target.dataset.p; if (p) slideBy(P.shift + p * n) } } })),
    { html: '<span>Set the shift</span><input type="number" step="0.1" min="-60" max="60" aria-label="Points toward blue, or below zero toward red" placeholder="' + duo.D[0] + ' +">', bind: e => { const i = e.querySelector('input'); if (P.shift) i.value = P.shift; i.onchange = () => { if (isFinite(i.value)) slideBy(+i.value) } } },
    { t: 'Statewide tie', cut: true, go: () => slideBy(-real0()[0]) }, { t: 'Tipping point', s: 'majority flips', go: () => { const t = tip(); slideBy(-t - Math.sign(t) * .01) } }, { t: 'No shift', s: P.shift ? lead(P.shift) : 'now', off: !P.shift, go: () => slideBy(0) }]
}
