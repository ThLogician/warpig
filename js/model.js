// What the app knows: results, colors, choices and saved maps. No page code in here.
export const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' }
// DC and Puerto Rico open and can be drawn like any state, but they aren't states. Not being enumerable keeps them out of every list and total of the fifty
export const MORE = { DC: 'District of Columbia', PR: 'Puerto Rico' }; for (const k in MORE) Object.defineProperty(STATES, k, { value: MORE[k] })
export const EVERY = Object.entries({ ...STATES, ...MORE }).sort((a, b) => a[1].localeCompare(b[1]))   // for lists he picks from
export const FIPS = Object.fromEntries('AL01 AK02 AZ04 AR05 CA06 CO08 CT09 DE10 DC11 FL12 GA13 HI15 ID16 IL17 IN18 IA19 KS20 KY21 LA22 ME23 MD24 MA25 MI26 MN27 MS28 MO29 MT30 NE31 NV32 NH33 NJ34 NM35 NY36 NC37 ND38 OH39 OK40 OR41 PA42 RI44 SC45 SD46 TN47 TX48 UT49 VT50 VA51 WA53 WV54 WI55 WY56 PR72'.split(' ').map(s => [s.slice(2), s.slice(0, 2)]))
export const LAST = 2026   // the newest election here
export const congress = y => (y - 1786) / 2
export const dayOf = y => { const d = new Date(y, 10, 1); d.setDate(1 + (8 - d.getDay()) % 7 + 1); return d }   // Tuesday after the first Monday
export const dateIn = d => { const p = n => String(n).padStart(2, '0'), m = p(d.getMonth() + 1), a = p(d.getDate()), y = d.getFullYear(); return { 0: `${m}/${a}/${y}`, 1: `${a}/${m}/${y}`, 2: `${y}/${m}/${a}` }[S.set.date] }

// ---- choices, remembered in this browser ----
export const VERSION = '2.2.0', RELEASED = 'December 31, 2026'
const KEY = 'warpig', saved = (() => { try { return JSON.parse(localStorage[KEY] || '{}') } catch { return {} } })()
export const S = {
  k: 'H', year: LAST, want: LAST, st: null, src: 'past', cmp: null, edit: null, pick: 'D', draw: null, mine: null, tones: {},
  margins: { safe: 15, likely: 5, lean: 1 }, dates: [], ...saved,
  set: { national: 'totals', seats: 'state', flips: 0, pie: 'margins', ballot: 0, ev: 'state', heldMap: 0, heldLeg: 1, heldPie: 1, cycle: 1, specials: 1, date: 0, relief: 0, flat: 1, topo: 0, streets: 0, sat: 0, tribal: 0, soft: {}, contours: 0, ridges: 0, water: 1, towns: 1, strength: 78, height: 3, neighbors: 0, houses: 1, popC: 0, popT: 0, popP: 0, popB: 0, popWas: 'popC,popT,popP,popB', hub: 0, quality: 'auto', move: 'two', swipe: 'move', asked: 0, met: 0, look: '', theme: 'dark', text: 'normal', open: 'us', two: 'each', keys: 1, det: 'off,shape,pvi,votes,vap,land,all|', panes: 'district', order: 'k', maps: 'updated,1', tpl: '', ...saved.set },
}
S.dates ??= []; S.tones ??= {}; S.drew ??= null; S.chart = null; S.cmpc = null; S.old = saved.edits && Object.keys(saved.edits).length ? { y: saved.year, e: saved.edits } : null; delete S.edits; delete S.undo
 S.seen ??= saved.set ? '1.4.0' : VERSION
// Maps start flat since 1.9.1. Settings saved before then have the mountains on only because that was how they came, so they're turned off once
if (saved.set && !saved.set.flat) S.set.relief = 0
export const FIRST_SET = { national: 'totals', seats: 'state', flips: 0, pie: 'margins', ballot: 0, ev: 'state', heldMap: 0, heldLeg: 1, heldPie: 1, cycle: 1, specials: 1, date: 0, relief: 0, topo: 0, streets: 0, sat: 0, tribal: 0, soft: {}, contours: 0, ridges: 0, water: 1, towns: 1, strength: 78, height: 3, neighbors: 0, houses: 1, popC: 0, popT: 0, popP: 0, popB: 0, quality: 'auto', move: 'two', swipe: 'move', theme: 'dark', text: 'normal', open: 'us', two: 'each', keys: 1, det: 'off,shape,pvi,votes,vap,land,all|', panes: 'district', order: 'k' }
// Whoever was on the newest election stays on the newest one
S.want = saved.want ?? S.year; if (S.want >= (saved.last ?? 2024)) { S.want = LAST; if (S.k === 'H') S.year = LAST }
S.st = null; S.edit = null; S.draw = null; S.cmp = null
// In a state whose legislature wasn't up, S.year is that state's own election. The next visit starts on the year he picked
const said = () => JSON.stringify({ k: S.k, year: S.st && S.src === 'past' && (S.k === 'U' || S.k === 'L') ? Math.max(2000, S.want) : S.year, want: S.want, last: LAST, src: S.src, mine: S.mine, margins: S.margins, tones: S.tones, set: S.set, dates: S.dates, drew: S.drew, seen: S.seen, nagged: S.nagged })
// Comparing with a map of his own can't go in the address, so this tab remembers it for a reload
export const cmpWas = () => { try { return sessionStorage.warpigCmp || null } catch { return null } }
export const keep = () => { try { sessionStorage.warpigCmp = S.cmp && (S.cmp[0] === '#' || S.src === 'mine') ? S.cmp : ''; localStorage[KEY] = said() } catch { /* private window */ } }
// WarPig open in another tab: its choices arrive here too, so neither tab puts an old copy back over the other's
addEventListener('storage', e => {
  if (e.key === PKEY && e.newValue) { try { const o = JSON.parse(e.newValue); joinPlay(o, o.v === 2); dispatchEvent(new Event('played')) } catch { /* not ours */ } }   // a tab still on an older WarPig leaves things out, so put them back
  if (e.key !== KEY || !e.newValue) return; let o; try { o = JSON.parse(e.newValue) } catch { return }
  const was = JSON.stringify([S.set, S.margins, S.tones]); if (o.set) Object.assign(S.set, o.set); if (o.margins) S.margins = o.margins; if (Array.isArray(o.dates)) S.dates = o.dates; if (o.tones) S.tones = o.tones; S.drew = o.drew ?? S.drew; S.seen = o.seen ?? S.seen; S.nagged = o.nagged ?? S.nagged
  if (JSON.stringify([S.set, S.margins, S.tones]) !== was) dispatchEvent(new Event('settled'))
})

// ---- what he has earned in the challenges, remembered here too ----
// c: best medal (m), and for each medal its best time (t), strokes (s) and first day (d), with f for how it was done. now: the attempt in progress. b: achievements. life: running totals
// open: states he used a free pass on. won: when he won each state. had: looks earned when there were other ways to. log: his latest medals, as [minute, challenge, medal]. see: what the campaign has already shown him
export const today = (d = new Date()) => d.toLocaleDateString('en-CA')
const PKEY = 'warpigPlay', FRESH = () => ({ v: 2, c: {}, now: {}, b: {}, life: {}, days: [], daily: {}, secret: [], open: [], won: {}, had: [], log: [], see: {} })
const PACKS = 'od|dt|th|hr|ud|cl|pm|nn|dw|gi|sg|sb|lo|lc', KEYS = new RegExp(`^([A-Z]{2}|${PACKS})\\.[a-z]{2,12}$`), FEATS = /^[a-zA-Z]{0,20}$/
// Whatever was saved, made whole: a damaged piece is dropped, and the rest still opens
const fit = o => {
  const f = FRESH(); if (!o || typeof o !== 'object') return f; for (const k in f) if (o[k] !== null && typeof o[k] === typeof f[k] && Array.isArray(o[k]) === Array.isArray(f[k])) f[k] = o[k]
  for (const [k, c] of Object.entries(f.c)) if (!Number.isInteger(c?.m)) delete f.c[k]; else for (const i of 'tsd') if (!c[i] || typeof c[i] !== 'object') c[i] = {}; return f
}
export const play = (() => { try { return fit(JSON.parse(localStorage[PKEY] || '{}')) } catch { return FRESH() } })()
try { const old = JSON.parse(localStorage.warpigStars || 'null'); if (old) { ['warm', 'shape', 'split', 'mirror', 'close', 'blue', 'red', 'quiet', 'speed', 'marathon', 'experts'].forEach((k, i) => { if (old[i] > 0) play.c['VA.' + k] ??= { m: Math.min(3, old[i]), t: {}, s: {}, d: {} } }); localStorage[PKEY] = JSON.stringify(play); localStorage.removeItem('warpigStars') } } catch { /* nothing from before */ }
// Before 2.0 four looks came with medals, not votes, and nothing kept the time a state was won. What he had then stays his. Three achievements have changed names or grown since
const renamed = b => { const { whole: w, twelve, ...r } = b ?? {}; if (w) r.whole1 = w; if (r.nose?.l === 1) r.nose = { ...r.nose, l: 2 }; return r }
function older(p) {
  const n = Object.values(p.c).filter(c => c.m > 0).length, st = new Map(); for (const [k, c] of Object.entries(p.c)) if (c.m && /^[A-Z]{2}\./.test(k)) { const s = k.slice(0, 2); if (!st.has(s)) st.set(s, []); st.get(s).push(Object.values(c.d ?? {}).sort()[0] ?? today()) }
  for (const [id, ok] of [['blue', n >= 5], ['atlas', st.size >= 5], ['night', Object.values(p.c).filter(c => c.m >= 3).length >= 10], ['va', st.get('VA')?.length === 12]]) if (ok && !p.had.includes(id)) p.had.push(id)
  for (const [s, l] of st) if (l.length >= 4) p.won[s] ??= Math.round(new Date(l.sort()[3] + 'T12:00') / 6e4); p.v = 2
}
if (play.v < 2) { play.b = renamed(play.b); older(play) }
export const keepPlay = () => { try { localStorage[PKEY] = JSON.stringify(play) } catch { /* private window */ } }
export const mapId = (kind, key) => `${kind}-${key.replace('.', '_')}`
export function joinPlay(o, quiet) {   // from a backup: the better of the two, one challenge at a time
  if (!o || typeof o !== 'object') return; const key = k => KEYS.test(k), day = d => /^\d{4}-\d\d-\d\d$/.test(d), each = x => Object.entries(x && typeof x === 'object' ? x : {}), nums = (a, b, f) => { const r = { ...a }; for (const [k, v] of each(b)) if (/^[1-4]$/.test(k) && Number.isFinite(v) && v >= 0) r[k] = k in r ? f(r[k], v) : v; return r }
  for (const [k, x] of each(o.c)) if (key(k) && whole(x?.m, 0, 4)) { const a = play.c[k] ?? { m: 0, t: {}, s: {}, d: {} }; const d = { ...a.d }; for (const [i, v] of each(x.d)) if (/^[1-4]$/.test(i) && day(v) && !(d[i] <= v)) d[i] = v; play.c[k] = { m: Math.max(a.m, x.m), t: nums(a.t, x.t, Math.min), s: nums(a.s, x.s, Math.min), d, ...(a.f || x.f ? { f: [...new Set((a.f ?? '') + (FEATS.test(x.f ?? '') ? x.f ?? '' : ''))].join('') } : {}), ...Object.fromEntries(['n', 'g'].map(i => [i, Math.max(a[i] | 0, x[i] | 0)]).filter(e => e[1] > 0 && e[1] < 1e6)) } }
  for (const [k, x] of each(o.now)) if (key(k) && !play.now[k] && Number.isFinite(x?.t)) play.now[k] = { t: x.t, s: x.s | 0, h: x.h | 0, u: x.u | 0, e: x.e | 0, r: x.r | 0, l: x.l | 0, n: x.n | 0, m: Math.min(4, x.m | 0), x: 1 }
  for (const [k, x] of each(o.v === 2 ? o.b : renamed(o.b))) if (/^[\w.-]{1,30}$/.test(k) && whole(x?.l, 0, 4) && (x.l || day(x.g))) { const a = play.b[k], g = [a?.g, x.g].filter(day).sort()[0], b = !a || a.l < x.l ? { l: x.l, d: day(x.d) ? x.d : today() } : { l: a.l, d: a.d }; play.b[k] = g ? { ...b, g } : b }
  for (const [k, v] of each(o.life)) if (/^\w{1,8}$/.test(k) && Number.isFinite(v)) play.life[k] = Math.max(play.life[k] ?? 0, v)
  for (const [k, v] of each(o.daily)) if (day(k) && whole(v, 1, 4)) play.daily[k] = Math.max(play.daily[k] ?? 0, v)
  const text = (l, f) => (Array.isArray(l) ? l : []).filter(f); play.open = [...new Set([...play.open, ...text(o.open, s => STATES[s])])]; play.had = [...new Set([...play.had, ...text(o.had, s => /^[a-z]{2,8}$/.test(s))])]
  for (const [k, v] of each(o.won)) if (STATES[k] && Number.isFinite(v) && !(play.won[k] <= v)) play.won[k] = v
  for (const [k, v] of each(o.see?.wore)) if (/^[a-z]{2,8}$/.test(k) && whole(v, 1, 4)) (play.see.wore ??= {})[k] = Math.max(play.see.wore[k] ?? 0, v)
  const seen = new Set(play.log.map(x => x.join())); play.log = [...play.log, ...text(o.log, x => Array.isArray(x) && Number.isFinite(x[0]) && key(x[1]) && whole(x[2], 1, 4) && !seen.has(x.join()))].sort((a, b) => a[0] - b[0]).slice(-800); if (o.v !== 2) older(play)
  play.days = [...new Set([...play.days, ...(Array.isArray(o.days) ? o.days : []).filter(day)])].sort()
  for (const x of Array.isArray(o.secret) ? o.secret : []) hide(x); if (!quiet) keepPlay()
}
// An achievement someone wrote for him. It stays out of sight until he earns it.
export function hide(x) { if (typeof x?.t !== 'string' || typeof x.w !== 'string' || !x.t.trim()) return; const s = { t: x.t.slice(0, 60), m: String(x.m ?? '').slice(0, 400), w: x.w.slice(0, 20), ...(/^\d{4}-\d\d-\d\d$/.test(x.d) ? { d: x.d } : {}) }, a = play.secret.find(y => y.t === s.t); if (a) { if (s.d && !a.d) a.d = s.d } else if (play.secret.length < 40) play.secret.push(s) }

// ---- files, fetched once ----
const got = new Map()
export const load = path => { if (!got.has(path)) got.set(path, fetch(path).then(r => { if (!r.ok) throw Error(path); return r.json() }).catch(e => { got.delete(path); throw e })); return got.get(path) }
// A state's precinct shapes, opened off to the side so the page never stalls
export const shapes = async st => (await import('./ask.js')).ask({ do: 'base', st })
// ---- colors ----
export const SHADE = { D: ['#10234E', '#1C408C', '#587CCC', '#8AAFFF', '#949BB3'], R: ['#600E15', '#BE1C29', '#FF5864', '#FF8B98', '#CF8980'] }
export const TOSS = '#6C6E74', TIE = '#B47BFF', OFF = '#28292F'
export const GROUPS = ['Current', 'Safe', 'Likely', 'Lean', 'Tilt']
// m: Democratic lead in points, below zero for Republicans. null: nobody ran against the winner.
export const group = m => { const a = Math.abs(m), g = S.margins; return a >= g.safe ? 1 : a >= g.likely ? 2 : a >= g.lean ? 3 : 4 }
export const shade = m => m === 0 ? TOSS : SHADE[m > 0 ? 'D' : 'R'][group(m)]
// The two parties, short and long. Puerto Rico's largest two aren't the country's: there, blue is the New Progressives and red is the Popular Democrats, which are their own colors
const US = { D: ['D', 'Democratic', 'Democrats'], R: ['R', 'Republican', 'Republicans'], votes: {} }, ISLA = { D: ['PNP', 'New Progressive', 'New Progressives'], R: ['PPD', 'Popular Democratic', 'Popular Democrats'], votes: { '16_GOV': '2016 governor', '16_CONG': '2016 resident commissioner' } }, CAPITAL = { ...US, votes: { '20_SEN': '2020 shadow senator', '18_CONG': '2018 delegate' } }
export let duo = US; export const sides = st => { duo = st === 'PR' ? ISLA : st === 'DC' ? CAPITAL : US }
export const lead = m => m === 0 ? 'Tossup' : `${duo[m > 0 ? 'D' : 'R'][0]} +${Math.abs(m).toFixed(1)}`

// ---- saved drawings, in this browser's own database ----
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi
// How a map looks: its colors, labels and lines. Also the notes and labels he gives it in My Maps
export const tidyLook = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^\w{2,8}$/.test(k) && (v === null || typeof v === 'string' && /^[\w:+]{1,200}$/.test(v) || v === 0 || v === 1)).slice(0, 20))
// How a map's layers are drawn. Anything odd in a file is put right or left out
const between = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== '' ? Math.max(a, Math.min(b, +v)) : d
const HUE = /^#[0-9a-f]{6}$/i
export const tidyTops = l => (Array.isArray(l) ? l : []).filter(t => ['f', 'm', 'o', 'y'].includes(t?.k) && /^[\w-]{1,40}$/.test(t.i)).slice(0, 12).map(t => ({ k: t.k, i: String(t.i), n: String(t.n ?? 'Layer').slice(0, 60), on: [...'lftp'].filter(c => String(t.on ?? 'lftp').includes(c)).join(''), c: HUE.test(t.c) ? t.c : '#7fe0ff', w: between(t.w, 1, 10, 2.5), d: between(t.d, 0, 2, 0) | 0, s: between(t.s, 10, 100, 100), f: between(t.f, 5, 100, 25), own: t.own ? 1 : 0, ...(typeof t.b === 'string' ? { b: t.b.slice(0, 60) } : {}) }))
export function tidy(m) {   // a map from a file: keep what makes sense, or nothing
  if (!m || !STATES[m.st] || !['congress', 'upper', 'lower', 'other'].includes(m.level) || !whole(m.n, 2, 250) || !Array.isArray(m.a) || m.a.length % 2 || !m.a.every((v, i) => whole(v, i % 2 ? 0 : 1, i % 2 ? m.n : 1e6))) return null
  const run = (a, lo) => Array.isArray(a) && a.length > 1 && a.length % 2 === 0 && a.every((v, i) => whole(v, i % 2 ? lo : 1, i % 2 ? m.n : 1e6)), seats = Array.isArray(m.seats) && m.seats.length === m.n && m.seats.every(v => whole(v, 1, 20)), cuts = Object.entries(m.b && typeof m.b === 'object' ? m.b : {}).filter(([u, a]) => whole(+u, 0, 1e5) && run(a, 0)).slice(0, 3e4)
  const each = (o, f) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => whole(+k, 1, m.n) && f(v))), id = typeof m.id === 'string' && /^[\w-]{1,40}$/.test(m.id) ? m.id : Math.random().toString(36).slice(2, 9), when = v => whole(v, 1, 9e15) ? v : Date.now()
  return { id, name: String(m.name ?? 'My map').slice(0, 60), st: m.st, level: m.level, n: m.n, a: m.a, ...(cuts.length ? { b: Object.fromEntries(cuts) } : {}), ...(seats ? { seats: m.seats } : {}), names: each(m.names, v => typeof v === 'string' && v.length < 40), colors: each(m.colors, v => /^#[0-9a-f]{6}$/i.test(v)), locked: (Array.isArray(m.locked) ? m.locked : []).filter(k => whole(k, 1, m.n)), lock: !!m.lock, vote: typeof m.vote === 'string' ? m.vote : undefined, shift: Number.isFinite(m.shift) ? m.shift : 0, pins: (Array.isArray(m.pins) ? m.pins : []).filter(q => typeof q?.t === 'string' && Math.abs(q.x) <= 180 && Math.abs(q.y) <= 90).slice(0, 200).map(q => ({ t: q.t.slice(0, 40), x: +q.x, y: +q.y })), ...(m.over?.geo?.type === 'FeatureCollection' && Array.isArray(m.over.geo.features) && m.over.geo.features.length < 2e4 && m.over.geo.features.every(f => /^(Multi)?(LineString|Polygon)$/.test(f?.geometry?.type) && Array.isArray(f.geometry.coordinates)) ? { over: { name: String(m.over.name ?? '').slice(0, 40), geo: { type: 'FeatureCollection', features: m.over.geo.features.map(f => ({ type: 'Feature', properties: {}, geometry: { type: f.geometry.type, coordinates: f.geometry.coordinates } })) } } } : {}), ...(Array.isArray(m.tops) && m.tops.length ? { tops: tidyTops(m.tops) } : {}), ...(m.look ? { look: tidyLook(m.look) } : {}), ...(Array.isArray(m.labels) && m.labels.length ? { labels: [...new Set(m.labels.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 30)))].slice(0, 12) } : {}), ...(typeof m.about === 'string' && m.about.trim() ? { about: m.about.trim().slice(0, 1000) } : {}), created: when(m.created), updated: when(m.updated), ...(/^([A-Z]{2}|od|dt|th|hr)\.[a-z]{2,10}$/.test(m.ch) ? { ch: m.ch } : {}), ...(whole(m.medal, 1, 4) ? { medal: m.medal } : {}), ...(Number.isFinite(m.rank) ? { rank: m.rank } : {}) }
}
const db = new Promise((ok, no) => {
  const q = indexedDB.open('warpig', 3); q.onupgradeneeded = () => { const d = q.result, have = d.objectStoreNames; for (const [n, keyPath] of [['maps', 'id'], ['past', 'k'], ['steps', 'k'], ['bits', 'k'], ['charts', 'id']]) if (!have.contains(n)) d.createObjectStore(n, { keyPath }) }
  q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); location.reload() }; ok(q.result) }; q.onerror = () => no(q.error); q.onblocked = () => dispatchEvent(new Event('blocked'))
})
const run = async (mode, f, box = 'maps') => { const s = (await db).transaction(box, mode).objectStore(box), q = f(s); return new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) }) }
const span = id => IDBKeyRange.bound(id + '|', id + '|\uffff'), air = 'BroadcastChannel' in globalThis ? new BroadcastChannel('warpig') : null
if (air) air.onmessage = e => dispatchEvent(new CustomEvent('elsewhere', { detail: e.data }))   // another tab saved or deleted a map
export const maps = {
  all: async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.updated - a.updated), one: id => run('readonly', s => s.get(id)),
  put: async m => { await run('readwrite', s => s.put(m)); air?.postMessage({ id: m.id, t: m.updated }) },
  // Saves a map and its undo steps together, unless another tab has saved it since this one last looked. Then nothing is written, and the newer copy comes back to be joined with this one.
  async keep(m, since, steps) {
    const newer = await new Promise(async (ok, no) => {
      const t = (await db).transaction(['maps', 'steps'], 'readwrite'), box = t.objectStore('maps'), s = t.objectStore('steps'), q = box.get(m.id); let found = null; t.oncomplete = () => ok(found); t.onerror = t.onabort = () => no(t.error)
      q.onsuccess = () => { const o = q.result; if (o && o.updated !== since) { found = o; return } box.put(m); if (steps) { for (const n of steps.cut) s.delete(`${m.id}|${n}`); for (const [n, a] of steps.add) s.put({ k: `${m.id}|${n}`, n, a }); s.put({ k: `${m.id}|`, at: m.updated, undo: steps.undo, redo: steps.redo }) } }
    }); if (!newer) air?.postMessage({ id: m.id, t: m.updated }); return newer
  },
  steps: async (id, at) => { const l = await run('readonly', s => s.getAll(span(id)), 'steps'), head = l.find(x => x.k === id + '|'); if (head?.at !== at) return null; const by = new Map(l.filter(x => x.a).map(x => [x.n, x.a])); return { undo: head.undo.filter(n => by.has(n)), redo: head.redo.filter(n => by.has(n)), by } },
  del: async k => { await run('readwrite', s => s.delete(k)); for (const b of ['past', 'steps']) await run('readwrite', s => s.delete(span(k)), b); air?.postMessage({ id: k, gone: 1 }) },
}
// His results maps, each one a set of changes to a real election
export const charts = { all: async () => (await run('readonly', s => s.getAll(), 'charts')).sort((a, b) => b.updated - a.updated), one: id => run('readonly', s => s.get(id), 'charts'), put: async c => { await run('readwrite', s => s.put(c), 'charts'); air?.postMessage({ chart: c.id, t: c.updated }) }, del: async id => { await run('readwrite', s => s.delete(id), 'charts'); air?.postMessage({ chart: id, gone: 1 }) } }
export const bits = { get: async k => (await run('readonly', s => s.get(k), 'bits'))?.v, put: (k, v) => run('readwrite', s => s.put({ k, v }), 'bits'), del: k => run('readwrite', s => s.delete(k), 'bits'), all: async p => (await run('readonly', s => s.getAll(IDBKeyRange.bound(p, p + '\uffff')), 'bits')).map(x => x.v), keys: p => run('readonly', s => s.getAllKeys(IDBKeyRange.bound(p, p + '\uffff')), 'bits') }
// one dated copy for each day he works on a map, for the last 30 of them
export const versions = { put: async m => { const t = Date.now(), k = `${m.id}|${new Date(t).toLocaleDateString('en-CA')}`; await run('readwrite', s => s.put({ k, t, a: m.a, b: m.b, n: m.n, names: m.names }), 'past'); const l = await versions.all(m.id); for (const x of l.slice(30)) await run('readwrite', s => s.delete(x.k), 'past') }, all: async id => (await run('readonly', s => s.getAll(span(id)), 'past')).sort((a, b) => b.t - a.t) }
