// What the app knows: results, colors, choices and saved maps. No page code in here.
export const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' }
export const FIPS = Object.fromEntries('AL01 AK02 AZ04 AR05 CA06 CO08 CT09 DE10 FL12 GA13 HI15 ID16 IL17 IN18 IA19 KS20 KY21 LA22 ME23 MD24 MA25 MI26 MN27 MS28 MO29 MT30 NE31 NV32 NH33 NJ34 NM35 NY36 NC37 ND38 OH39 OK40 OR41 PA42 RI44 SC45 SD46 TN47 TX48 UT49 VT50 VA51 WA53 WV54 WI55 WY56'.split(' ').map(s => [s.slice(2), s.slice(0, 2)]))
export const YEARS = Array.from({ length: 26 }, (_, i) => 1976 + 2 * i), LAST = YEARS.at(-1)
export const congress = y => (y - 1786) / 2
const DAYS = y => { const d = new Date(y, 10, 1); d.setDate(1 + (8 - d.getDay()) % 7 + 1); return d }   // Tuesday after the first Monday
export const dayOf = y => DAYS(y)
export const dateText = y => { const d = DAYS(y), p = n => String(n).padStart(2, '0'), m = p(d.getMonth() + 1), a = p(d.getDate()); return { 0: `${m}/${a}/${y}`, 1: `${a}/${m}/${y}`, 2: `${y}/${m}/${a}` }[S.set.date] }

// ---- choices, remembered in this browser ----
const KEY = 'warpig', saved = (() => { try { return JSON.parse(localStorage[KEY] || '{}') } catch { return {} } })()
export const S = {
  year: LAST, st: null, level: 'us', src: 'past', cmp: null, edit: null, edits: {}, pick: 'D', undo: [], draw: null,
  margins: { safe: 15, likely: 5, lean: 1 }, dates: [], ...saved,
  set: { national: 'totals', seats: 'state', flips: 0, pie: 'margins', date: 0, relief: 1, topo: 0, streets: 0, contours: 0, ridges: 0, water: 1, towns: 1, strength: 78, height: 3, neighbors: 0, houses: 1, popC: 0, popT: 0, popP: 0, popB: 0, popWas: 'popC,popT,popP,popB', hub: 0, quality: 'auto', move: 'two', swipe: 'move', asked: 0, met: 0, look: '', ...saved.set },
}
S.edits ??= {}; S.dates ??= []
// Whoever was on the newest election stays on the newest one, unless their own changes start from the year they're on
if (!YEARS.includes(S.year) || S.year === (saved.last ?? 2024) && !(S.src === 'mine' && Object.keys(S.edits).length)) S.year = LAST
S.st = null; S.edit = null; S.draw = null; S.undo = []
export const keep = () => { try { localStorage[KEY] = JSON.stringify({ year: S.year, last: LAST, src: S.src, margins: S.margins, set: S.set, dates: S.dates, edits: S.edits, base: S.base }) } catch { /* private window */ } }

// ---- what he has earned in the challenges, remembered here too ----
// c: best medal, times and strokes for each challenge. now: the attempt in progress. b: achievements. life: running totals
const PKEY = 'warpigPlay', FRESH = () => ({ v: 1, c: {}, now: {}, b: {}, life: {}, days: [], daily: {}, secret: [] })
export const play = (() => { try { return { ...FRESH(), ...JSON.parse(localStorage[PKEY] || '{}') } } catch { return FRESH() } })()
try { const old = JSON.parse(localStorage.warpigStars || 'null'); if (old) { ['warm', 'shape', 'split', 'mirror', 'close', 'blue', 'red', 'quiet', 'speed', 'marathon', 'experts'].forEach((k, i) => { if (old[i] > 0) play.c['VA.' + k] ??= { m: Math.min(3, old[i]), t: {}, s: {}, d: {} } }); localStorage[PKEY] = JSON.stringify(play); localStorage.removeItem('warpigStars') } } catch { /* nothing from before */ }
export const keepPlay = () => { try { localStorage[PKEY] = JSON.stringify(play) } catch { /* private window */ } }
export const today = (d = new Date()) => d.toLocaleDateString('en-CA')
export const mapId = (kind, key) => `${kind}-${key.replace('.', '_')}`
export function joinPlay(o) {   // from a backup: the better of the two, one challenge at a time
  if (!o || typeof o !== 'object') return; const key = k => /^([A-Z]{2}|od|dt|th|hr)\.[a-z]{2,10}$/.test(k), day = d => /^\d{4}-\d\d-\d\d$/.test(d), each = x => Object.entries(x && typeof x === 'object' ? x : {}), nums = (a, b, f) => { const r = { ...a }; for (const [k, v] of each(b)) if (/^[1-4]$/.test(k) && Number.isFinite(v) && v >= 0) r[k] = k in r ? f(r[k], v) : v; return r }
  for (const [k, x] of each(o.c)) if (key(k) && whole(x?.m, 0, 4)) { const a = play.c[k] ?? { m: 0, t: {}, s: {}, d: {} }; const d = { ...a.d }; for (const [i, v] of each(x.d)) if (/^[1-4]$/.test(i) && day(v) && !(d[i] <= v)) d[i] = v; play.c[k] = { m: Math.max(a.m, x.m), t: nums(a.t, x.t, Math.min), s: nums(a.s, x.s, Math.min), d } }
  for (const [k, x] of each(o.now)) if (key(k) && !play.now[k] && Number.isFinite(x?.t)) play.now[k] = { t: x.t, s: x.s | 0, h: x.h | 0, u: x.u | 0, m: Math.min(4, x.m | 0), x: 1 }
  for (const [k, x] of each(o.b)) if (/^[\w.-]{1,30}$/.test(k) && whole(x?.l, 1, 4)) { const a = play.b[k]; if (!a || a.l < x.l) play.b[k] = { l: x.l, d: day(x.d) ? x.d : today() } }
  for (const [k, v] of each(o.life)) if (/^\w{1,8}$/.test(k) && Number.isFinite(v)) play.life[k] = Math.max(play.life[k] ?? 0, v)
  for (const [k, v] of each(o.daily)) if (day(k) && whole(v, 1, 4)) play.daily[k] = Math.max(play.daily[k] ?? 0, v)
  play.days = [...new Set([...play.days, ...(Array.isArray(o.days) ? o.days : []).filter(day)])].sort()
  for (const x of Array.isArray(o.secret) ? o.secret : []) hide(x); keepPlay()
}
// An achievement someone wrote for him. It stays out of sight until he earns it.
export function hide(x) { if (typeof x?.t !== 'string' || typeof x.w !== 'string' || !x.t.trim()) return; const s = { t: x.t.slice(0, 60), m: String(x.m ?? '').slice(0, 400), w: x.w.slice(0, 20), ...(/^\d{4}-\d\d-\d\d$/.test(x.d) ? { d: x.d } : {}) }, a = play.secret.find(y => y.t === s.t); if (a) { if (s.d && !a.d) a.d = s.d } else if (play.secret.length < 40) play.secret.push(s) }

// ---- files, fetched once ----
const got = new Map()
export const load = path => { if (!got.has(path)) got.set(path, fetch(path).then(r => { if (!r.ok) throw Error(path); return r.json() }).catch(e => { got.delete(path); throw e })); return got.get(path) }
// A state's precinct shapes, opened off to the side so the page never stalls
export const shapes = async st => (await import('./ask.js')).ask({ do: 'base', st })
let H
export const ready = Promise.all(['data/results.json', 'data/results-2026.json'].map(load)).then(l => { H = Object.assign({}, ...l) })

// ---- colors ----
export const SHADE = { D: ['#10234E', '#1C408C', '#587CCC', '#8AAFFF', '#949BB3'], R: ['#600E15', '#BE1C29', '#FF5864', '#FF8B98', '#CF8980'] }
export const TOSS = '#6C6E74', TIE = '#B47BFF', OFF = '#28292F'
export const GROUPS = ['Current', 'Safe', 'Likely', 'Lean', 'Tilt']
// m: Democratic lead in points, below zero for Republicans. null: nobody ran against the winner.
export const group = m => { const a = Math.abs(m), g = S.margins; return a >= g.safe ? 1 : a >= g.likely ? 2 : a >= g.lean ? 3 : 4 }
export const shade = (m, only) => only ? SHADE[only][0] : m === 0 ? TOSS : SHADE[m > 0 ? 'D' : 'R'][group(m)]
export const lead = m => m === 0 ? 'Tossup' : `${m > 0 ? 'D' : 'R'} +${Math.abs(m).toFixed(1)}`

// ---- races ----
const cache = new Map()
export function past(y, st) {
  const k = y + st
  if (!cache.has(k)) cache.set(k, (H[y]?.[st] ?? []).map(([d, total, c, how]) => {
    const w = c[0][2], r = c[1], m = r ? (c[0][3] - r[3]) / total * 100 : null
    return { st, d, total, c, how, w, m: m === null ? null : (w === 'D' ? 1 : -1) * Math.max(m, .001), only: r ? null : w, who: c[0][1] }
  }))
  return cache.get(k)
}
// How a race was decided, when it wasn't simply November's count
const HOW = { r: 'Decided in a runoff', f: 'Final count, after ranked-choice rounds', 1: 'First choices, before the ranked-choice rounds', p: 'Settled before November, under Louisiana\u2019s open primary' }
export const how = r => {
  const [k, x] = (r.how ?? '').split('|')
  if (k === 'i') return `Ran as an independent and sat with the ${r.w === 'D' ? 'Democrats' : 'Republicans'}`
  return k ? HOW[k] + (x ? `. Final: ${x}` : '') : r.total ? '' : 'Unopposed, so no vote was held'
}
// The nine states that voted on new lines in 2026. Missouri's new map was blocked and Virginia's was voided, so both kept their old ones.
export const REDREW = 'AL CA FL LA NC OH TN TX UT'.split(' ')
export const id = (st, d) => `${st}-${d || 'AL'}`
export function races(st) {
  const now = past(S.year, st)
  if (S.cmp) { const then = past(S.cmp, st); return now.map(r => { const o = then.find(x => x.d === r.d), v = x => x.m ?? (x.w === 'D' ? 100 : -100); return o ? { ...r, m: v(r) - v(o) || .001, only: null, was: o, diff: true } : { ...r, m: 0, only: null, diff: true } }) }
  const old = past(S.year - 2, st)
  return now.map(r => {
    const e = S.src === 'mine' ? S.edits[id(st, r.d)] : undefined, before = old.find(x => x.d === r.d)
    const x = e === undefined ? r : e === 'off' ? { ...r, off: true, w: null, m: 0, only: null } : { ...r, m: e, only: null, w: e > 0 ? 'D' : e < 0 ? 'R' : null, edited: true }
    return { ...x, flip: !!(before && x.w && before.w !== x.w && old.length === now.length) }
  })
}
export const fill = r => r.off ? OFF : shade(r.m, r.only)
export function seats(st) { const c = { D: 0, R: 0, T: 0 }; for (const r of races(st)) if (!r.off) c[r.diff ? (r.m > .01 ? 'D' : r.m < -.01 ? 'R' : 'T') : r.w ?? 'T']++; return c }
export function stateFill(st) {
  const { D, R } = seats(st); if (!D && !R) return TOSS
  if (D === R) return TIE
  return shade((Math.max(D, R) / (D + R) * 100 - 50) * .9001 * (D > R ? 1 : -1))
}
export function tipping() {   // the shift that would take away the winner's majority
  const all = Object.keys(STATES).flatMap(races).filter(r => r.w), D = all.filter(r => r.w === 'D'), R = all.filter(r => r.w === 'R'), w = D.length > R.length ? D : R
  const need = Math.floor(all.length / 2) + 1, l = w.map(r => r.m ?? (r.w === 'D' ? 100 : -100)).sort((a, b) => Math.abs(a) - Math.abs(b))
  return w.length >= need ? l[w.length - need] : 0
}
export function shift(points, sts) {
  const step = {}
  for (const st of sts) for (const r of races(st)) if (!r.off) { const k = id(st, r.d), m = (r.m ?? (r.w === 'D' ? 100 : -100)) + points; step[k] = S.edits[k]; S.edits[k] = Math.max(-100, Math.min(100, Math.abs(m) < 1e-9 ? 0 : m)) }
  S.undo.push(step); keep()
}
export function put(k, v) { S.undo.push({ [k]: S.edits[k] }); v === undefined ? delete S.edits[k] : S.edits[k] = v; keep() }
export function back() { const s = S.undo.pop(); if (!s) return; for (const k in s) s[k] === undefined ? delete S.edits[k] : S.edits[k] = s[k]; keep() }

// ---- saved drawings, in this browser's own database ----
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi
export function tidy(m) {   // a map from a file: keep what makes sense, or nothing
  if (!m || !STATES[m.st] || !['congress', 'upper', 'lower', 'other'].includes(m.level) || !whole(m.n, 2, 250) || !Array.isArray(m.a) || m.a.length % 2 || !m.a.every((v, i) => whole(v, i % 2 ? 0 : 1, i % 2 ? m.n : 1e6))) return null
  const run = (a, lo) => Array.isArray(a) && a.length > 1 && a.length % 2 === 0 && a.every((v, i) => whole(v, i % 2 ? lo : 1, i % 2 ? m.n : 1e6)), seats = Array.isArray(m.seats) && m.seats.length === m.n && m.seats.every(v => whole(v, 1, 20)), cuts = Object.entries(m.b && typeof m.b === 'object' ? m.b : {}).filter(([u, a]) => whole(+u, 0, 1e5) && run(a, 0)).slice(0, 3e4)
  const each = (o, f) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => whole(+k, 1, m.n) && f(v))), id = /^[\w-]{1,40}$/.test(m.id) ? m.id : Math.random().toString(36).slice(2, 9), when = v => whole(v, 1, 9e15) ? v : Date.now()
  return { id, name: String(m.name ?? 'My map').slice(0, 60), st: m.st, level: m.level, n: m.n, a: m.a, ...(cuts.length ? { b: Object.fromEntries(cuts) } : {}), ...(seats ? { seats: m.seats } : {}), names: each(m.names, v => typeof v === 'string' && v.length < 40), colors: each(m.colors, v => /^#[0-9a-f]{6}$/i.test(v)), locked: (Array.isArray(m.locked) ? m.locked : []).filter(k => whole(k, 1, m.n)), lock: !!m.lock, vote: typeof m.vote === 'string' ? m.vote : undefined, shift: Number.isFinite(m.shift) ? m.shift : 0, pins: (Array.isArray(m.pins) ? m.pins : []).filter(q => typeof q?.t === 'string' && Math.abs(q.x) <= 180 && Math.abs(q.y) <= 90).slice(0, 200).map(q => ({ t: q.t.slice(0, 40), x: +q.x, y: +q.y })), created: when(m.created), updated: when(m.updated), ...(/^([A-Z]{2}|od|dt|th|hr)\.[a-z]{2,10}$/.test(m.ch) ? { ch: m.ch } : {}), ...(whole(m.medal, 1, 4) ? { medal: m.medal } : {}), ...(Number.isFinite(m.rank) ? { rank: m.rank } : {}) }
}
export const tidyEdits = o => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => /^[A-Z]{2}-(\d{1,2}|AL)$/.test(k) && (v === 'off' || Number.isFinite(v) && Math.abs(v) <= 100)))
const db = new Promise((ok, no) => { const q = indexedDB.open('warpig', 2); q.onupgradeneeded = () => { const d = q.result, have = d.objectStoreNames; if (!have.contains('maps')) d.createObjectStore('maps', { keyPath: 'id' }); if (!have.contains('past')) d.createObjectStore('past', { keyPath: 'k' }) }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) })
const run = async (mode, f, box = 'maps') => { const s = (await db).transaction(box, mode).objectStore(box), q = f(s); return new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) }) }
export const maps = { all: async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.updated - a.updated), put: m => run('readwrite', s => s.put(m)), del: async k => { await run('readwrite', s => s.delete(k)); await run('readwrite', s => s.delete(span(k)), 'past') } }
const span = id => IDBKeyRange.bound(id + '|', id + '|\uffff')
// one dated copy for each day he works on a map, for the last 30 of them
export const versions = { put: async m => { const t = Date.now(), k = `${m.id}|${new Date(t).toLocaleDateString('en-CA')}`; await run('readwrite', s => s.put({ k, t, a: m.a, b: m.b, n: m.n, names: m.names }), 'past'); const l = await versions.all(m.id); for (const x of l.slice(30)) await run('readwrite', s => s.delete(x.k), 'past') }, all: async id => (await run('readonly', s => s.getAll(span(id)), 'past')).sort((a, b) => b.t - a.t) }
