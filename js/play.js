// Playing a challenge: the panel beside the map, medals, records and his best maps. The screen that holds them all is hall.js.
import { S, STATES, load, maps, play, keepPlay, today, mapId, hide } from './model.js'
import { $, esc, num, dialog, note, say, save, cheer } from './ui.js'
import { through, startDraw, leaveDraw, drawPart } from './app.js'
import { STANDARD, PACKS, ART, few } from './course.js'
import { facts, medal, read, sofar, met, sound, PRES } from './goals.js'
import { land, unrle, rle, mend } from './plan.js'
import { check } from './badges.js'
import { LOOKS, open as opened } from './looks.js'
import { EVERY, WIN, NEAR, VOTES, shut, reached, won, worth, count, metal, votes, passes, carried, inPack, packCount, ribbon } from './road.js'
import { METAL, puzzle, mountState, snap } from './campaign.js'
import { coinHTML, coin, specOf } from './mint.js'
import { open, shutScreen, band, prepare } from './hall.js'
export { open, shutScreen, check, prepare }

export const NAME = METAL
let book; export const levels = async () => book ??= await load('js/levels.json')
const DEF = new Map([...STANDARD.map(d => [d.id, d]), ...EVERY.flatMap(p => p.list.map(d => [`${p.id}.${d.id}`, { ...d, pack: p }]))])
const PARTS = { VA: ['county or city', 'counties and cities'], LA: ['parish', 'parishes'], AK: ['borough', 'boroughs'] }, RATE = ['Proportionality', 'Competitiveness', 'Minority', 'Compactness', 'Splitting']
const chamber = (st, lv) => lv === 'upper' ? st === 'NE' ? 'legislative' : 'state Senate' : ['AZ', 'ID', 'NJ', 'WA'].includes(st) ? 'legislative' : ['VA', 'MD', 'WV'].includes(st) ? 'House of Delegates' : ['CA', 'NV', 'NY', 'WI'].includes(st) ? 'Assembly' : 'state House'
export const clockText = s => { const p = n => String(n).padStart(2, '0'), h = Math.floor(s / 3600); return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}` }
export const rec = k => play.c[k] ?? { m: 0, t: {}, s: {}, d: {} }, strokes = n => `${num(n)} ${n === 1 ? 'stroke' : 'strokes'}`
export const artOf = def => ART[def.of ?? def.id]

// A challenge with its levels and wording for one state. key: VA.shape, or od.ridge for a pack
export function find(key, B = book) {
  const std = /^[A-Z]{2}\./.test(key), [a, b] = key.split('.'), def = DEF.get(std ? b : key), st = std ? a : def?.st, s = B.states[st]; if (!def || !s) return null
  const m = std && b === 'marathon' ? s.march : null, p = std ? null : B.packs[key], L4 = std ? s.levels[b] : p?.levels; if (!L4) return null
  const n = m?.n ?? def.n ?? s.n, lv = m?.lv ?? def.lv ?? s.lv, cap = m?.cap ?? p?.cap ?? def.cap ?? (def.lv ? 0 : s.cap), whole = !m && n === s.n && lv === s.lv, [county, counties] = PARTS[st] ?? ['county', 'counties'], v = s.v
  const w = { st, state: STATES[st], n, lv, v, mix: s.mix, cube: s.mix ** 3 / (s.mix ** 3 + (100 - s.mix) ** 3) * 100, t: Math.round(n * v / 100 - 1e-6), county, counties, chamber: chamber(st, lv), comp: whole ? s.comp : undefined, split: whole ? s.split : m?.split ?? p?.split, mino: whole ? s.mino : undefined, spl: whole ? s.real[4] : undefined, real: s.alias ? 'the computer’s map' : 'the real map', no: s.no, races: s.races, weak: RATE[s.real.indexOf(Math.min(...s.real))], a: '2016', b: '2020', ...def.words }
  w.topM = L4[0][0][0] === 'top'; w.torn = L4[0][0][0] === 'spl'; w.same = L4[0][0][0] === 'bell'; w.near = L4[0][0][0] === 'off'; w.sure = L4[0][0][0] === 'win' && L4[0][0][2] === n && L4[0][0][3] >= 0; w.shy = L4[0].some(g => g[0] === 'win' && g[3] < 0)
  return { key, std, def, st, n, lv, cap, w, levels: L4, real: s.real, held: p?.held, from: p?.a, rule: def.rule ?? '', name: def.name, place: std ? STATES[st] : `${def.pack.name} · ${STATES[st]}`, where: `${STATES[st]}, ${n} ${lv === 'congress' || lv === 'other' ? '' : chamber(st, lv) + ' '}districts`, say: def.say(w), art: artOf(def) }
}
const small = t => t[0].toLowerCase() + t.slice(1), Cap = t => t[0].toUpperCase() + t.slice(1); export const words = (c, k) => c.levels[k].map((g, i) => { const t = read(g, c.w); return i ? small(t) : t }).join(', plus ')
export const uses = (c, l) => c.levels.some(v => v.some(g => l.includes(g[0])))
export const base = c => c.rule === 'eye' ? 'Every map also needs connected districts, with nobody left out.' : `Every map also needs connected districts, nobody left out, and ${c.cap ? `every district within ${c.cap}% of the right size` : 'populations within 10% of each other'}.`
// What he can paint with here. Every challenge says so, before he starts and while he plays
const RULES = { once: 'Each spot takes paint only once: no undo, no eraser.', golf: 'Undoing a stroke doesn’t take it off the count.', held: 'The locked districts stay as they are.' }
export const paintWith = (c, tight) => { const all = ['County', 'City', 'Precinct', 'Block'], ok = c.rule === 'wide' ? ['County'] : all; return `<div class="may${tight ? ' tight' : ''}"><span>${tight ? 'Paint' : 'You can paint with'}</span>${all.map(l => `<i class="${ok.includes(l) ? 'on' : ''}">${l}<em class="sr">${ok.includes(l) ? ' yes' : ' no'}</em></i>`).join('')}</div>${!tight && RULES[c.rule] ? `<p class="dim">${RULES[c.rule]}</p>` : ''}` }
// Diamond asks for a feat of its own. Nothing mentions it before his first gold, and each one shows itself once he has gold there
export const bright = () => Object.values(play.c).some(c => c.m >= 3)

// ---- starting one ----
export async function start(key, o = {}) {
  const c = find(key, await levels()), id = mapId('now', key), top = maps.one(mapId('best', key)).catch(() => null); if (shut(key) && !o.from && key !== daily()) return say(`${shut(key)}.`); shutScreen(); $('dlg').close(); if (S.draw) await leaveDraw(false, false, S.st === c.st); await through(c.st)
  const mine = await maps.one(id).catch(() => null), kept = !o.fresh && !o.from && mine?.n === c.n ? mine : null, L = await land(c.st).catch(() => null); if (!L) return dialog(`<h2>${STATES[c.st]} isn’t on this computer yet</h2><p>Its precincts need the internet the first time. Check the connection, then try again.</p><div class="row"><button data-x>OK</button></div>`)
  if (!kept) { const n = Math.max(play.now[key]?.n ?? 0, rec(key).n ?? 0) + (o.from ? 0 : 1); play.now[key] = { t: 0, s: 0, h: 0, u: 0, e: 0, r: 0, l: 0, n, m: 0, ...(o.from ? { x: 1 } : {}) }; play.life.n = (play.life.n ?? 0) + 1 }
  if (key === daily()) play.now[key].day = today(); play.now[key].at = Date.now(); keepPlay()   // today's counts however he gets to it
  const a = o.from ? o.from.a : c.def.id === 'speed' ? broken(c, L) : c.from ? c.from : c.rule === 'keep' ? rle(mend(L, todays(c, L), c.n)) : [L.n, 0]
  const map = kept ?? { id, ch: key, name: `${c.name}, ${STATES[c.st]}`, st: c.st, level: c.lv, n: c.n, a, ...(o.from?.b ? { b: o.from.b } : {}), names: {}, colors: {}, locked: c.held ? [...c.held] : [], created: Date.now(), updated: Date.now(), vote: PRES }
  await startDraw({ map, kept: !!kept, since: mine?.updated ?? 0, attach: () => attach(top) })
}
const todays = (c, L) => { const s = book.states[c.st]; return unrle(s.base ?? L.u.maps[s.key]) }
function broken(c, L) { const s = book.states[c.st], a = todays(c, L); let i = 0; for (let j = 0; j < s.fix.length; j += 2) { i += s.fix[j]; a[i] = s.fix[j + 1] } return rle(a) }

// ---- while he draws ----
let C = null, dr = null, F = null, timer = 0, shown = false, best = null, X = null, wait = 0, fresh = null, was = null
const now = () => play.now[C.key] ??= { t: 0, s: 0, h: 0, u: 0, m: 0, x: 1 }, sealed = () => C.rule === 'veil' || C.rule === 'eye'   // these are judged once, when he says so
const look = (run = 0) => { const w = now(); return facts(dr.P, { real: C.real, cap: C.cap, time: w.t, strokes: w.s, u: w.u, e: w.e ?? 0, run, set: C.idx, base: was }) }
export async function attach(top) {
  const key = S.draw?.ch; if (!key) return; detach(); const c = find(key, await levels()); if (!c || S.draw?.ch !== key) return; C = c; dr = await drawPart(); const L = dr.L, fips = L.byCounty.map(l => L.u.ids[l[0]].slice(0, 5))
  C.idx = c.def.set?.map(f => fips.indexOf(f)).filter(i => i >= 0); was = uses(c, ['kept']) ? mend(L, todays(c, L), c.n) : null; best = await (top ?? maps.one(mapId('best', key)).catch(() => null)) ?? null; if (C?.key !== key) return
  X = { w: c.w, ...insight(L, c.n) }; if (!now().done) dr.setRule(C.rule, { held: c.held }); dr.onChange.add(watch); dr.onStroke.add(stroke); dr.onStop.push(detach); timer = setInterval(beat, 1000); shown = true; watch(true)
}
export function detach() { if (!C) return; clearInterval(timer); clearTimeout(wait); dr.onChange.delete(watch); dr.onStroke.delete(stroke); if (dr.rule) dr.setRule(''); C = null; F = null; fresh = null; note(null); badge(); keepPlay() }
// Facts about the state that the hints use
function insight(L, n) {
  const u = L.u, v = u.votes[PRES], va = L.st === 'VA', all = L.byCounty.map((l, c) => { const s = a => l.reduce((x, i) => x + a[i], 0); return { c, p: s(u.pop[0]), d: s(v[0]) - s(v[1]), v: (s(v[0]) - s(v[1])) / (s(v[0]) + s(v[1]) || 1), a: s(u.vap[0]), m: s(u.vap[0]) - s(u.vap[1]) } }), ideal = L.total / n
  const name = x => { const t = u.counties[x.c].replace(/'/g, '’'), f = +u.ids[L.byCounty[x.c][0]].slice(2, 5); return f >= 500 && L.st !== 'AK' ? !va || u.counties.filter(y => y === t).length > 1 ? `${t.replace(/ City$/, '')} City` : t : va ? `${t} County` : L.st === 'LA' ? `${t} Parish` : L.st === 'AK' ? t : `${t} County` }, best = (l, f, k = 3) => [...l].sort((a, b) => f(b) - f(a)).slice(0, k), top = (...a) => best(...a).map(name)
  const side = z => { const won = best(all.filter(x => x.d * z > 0), x => x.d * z); return (won.length > 1 ? won : [...won, ...best(all.filter(x => !won.includes(x) && x.p > ideal * .04), x => x.v * z, 3 - won.length)]).map(name) }   // where a party wins nowhere, the places it does best
  return { big: top(all.filter(x => x.p > ideal * 1.05), x => x.p, 4), D: side(1), R: side(-1), M: top(all.filter(x => x.p > ideal * .03), x => x.m / x.a) }
}
function watch(first) {
  if (!C || S.draw?.ch !== C.key || !dr.P) return; F = look()
  if (!sealed()) { const m = sound(F) ? medal(C.levels, F) : 0; if (m) reach(m, first === true) }
  if (shown) panel(); badge()
}
const LV = { county: 1, city: 2, precinct: 4, block: 8 }
function stroke(s, kind) {
  if (!C) return; const w = now(), l = play.life, d = today(); w.at = Date.now()
  if (kind === 'undo') { w.u++; if (w.u === 50) check({ type: 'undo', now: w }) }
  else {
    w.s++; l.s = (l.s ?? 0) + 1; w.l = (w.l ?? 0) | (LV[dr.painting()] ?? 0); let q = 0; for (const [i, old] of s) { const p = dr.people(i); q += p; if (old) dr.P.is(i) ? w.r = (w.r ?? 0) + p : w.e = (w.e ?? 0) + 1 } l.q = (l.q ?? 0) + q
    if (!play.days.includes(d)) play.days.push(d); if (w.s === 1 || w.s % 20 === 0) check({ type: 'stroke' })
  }
  keepPlay()
}
function beat() {
  if (!C || document.hidden || $('dlg').open || !$('play').hidden || S.draw?.ch !== C.key) return; const w = now(); if (w.done) return; w.t++; play.life.sec = (play.life.sec ?? 0) + 1
  const e = $('clk'); if (e) e.textContent = clockText(w.t); if (w.t % 10 === 0) keepPlay(); if (shown && C.levels.some(l => l.some(g => g[0] === 'time' && g[1] === w.t))) watch()
}
// How a medal was won, one letter for each thing worth remembering: h no hints, and for gold H no hints, C no undo or eraser, F the first try, W whole counties only, B all four paint levels, O nobody moved twice, N after dark. Also b for blocks, and P when one district holds the highest and the lowest ground
const how = (w, m) => { if (w.x) return ''; const hr = new Date().getHours(); return (w.h ? '' : 'h') + (w.l & 8 ? 'b' : '') + (F.peak ? 'P' : '') + (m < 3 ? '' : (w.h ? '' : 'H') + (w.u || w.e ? '' : 'C') + (w.n === 1 ? 'F' : '') + (w.l === 1 ? 'W' : '') + (w.l === 15 ? 'B' : '') + (w.r || w.e ? '' : 'O') + (hr >= 21 || hr < 5 ? 'N' : '')) }
// He has reached medal m on this map
function reach(m, quiet) {
  const w = now(), key = C.key, r = rec(key), up = m > w.m, old1 = w.m, rank = C.def.rank?.(F) ?? 0, d = today(), old = r.m, st = C.st, std = C.std; let broke = false, half = false
  const had = up && { won: won(st), metal: metal(st), votes: votes(), near: NEAR[st].filter(reached), looks: LOOKS.filter(opened).map(l => l.id), pass: carried().length, pack: std ? 0 : ribbon(C.def.pack) }
  if (up) {
    for (let k = w.m + 1; k <= m; k++) { if (!w.x) for (const [o, v] of [[r.t, w.t], [r.s, w.s]]) { if (o[k] !== undefined && v < o[k]) { broke = true; if (o === r.t && v * 2 <= o[k] && k === 3) half = true } if (!(o[k] <= v)) o[k] = v } r.d[k] ??= d }
    if (w.b === undefined) w.b = w.t; if (!w.m) play.life.f = (play.life.f ?? 0) + 1; if (broke) play.life.rb = (play.life.rb ?? 0) + 1; fresh = { m, old, broke, t: w.t, s: w.s }; w.m = m; r.m = Math.max(r.m, m); r.n = Math.max(r.n ?? 0, w.n ?? 1); const f = how(w, m); if (f) r.f = [...new Set((r.f ?? '') + f)].join(''); play.c[key] = r; if (w.day) play.daily[w.day] = Math.max(play.daily[w.day] ?? 0, m); if (m >= 3 && old1 < 3 && !w.x) play.life.hs = w.h ? 0 : (play.life.hs ?? 0) + 1; const wore = play.see.wore ??= {}, on = S.set.look || 'std'; wore[on] = Math.max(wore[on] ?? 0, m)
    if (!w.x) { play.log.push([Math.round(Date.now() / 6e4), key, m]); if (play.log.length > 900) play.log.splice(0, 100) } if (std && !had.won && won(st)) play.won[st] = Math.round(Date.now() / 6e4); keepPlay()
  }
  if (!best || m > best.medal || m === best.medal && rank > (best.rank ?? -1e99)) { clearTimeout(wait); const c = JSON.parse(JSON.stringify(S.draw)), id = mapId('best', key); best = { ...c, a: rle(dr.P.d), b: dr.cuts(), id, medal: m, rank, updated: Date.now() }; const b = best; wait = setTimeout(() => maps.put(b).catch(() => 0), up ? 0 : 900) }
  if (!up || quiet) return; const n = std ? count(st) : packCount(C.def.pack), piece = !old && (std ? `A new piece of ${STATES[st]}, ${n} of 12.` : `${n} of ${C.def.pack.list.length} in ${C.def.pack.name}.`)
  cheer({ first: 1, icon: coinHTML(m, 64, C.art), small: `${C.name}, ${STATES[st]}`, title: NAME[m], text: piece || (m === 4 ? 'A feat of its own, and you did it.' : m < 3 ? `Next: ${small(words(C, m))}.` : broke ? 'A new record.' : 'That’s the top of the list.') })
  const news = std ? called(st, had) : tied(C.def.pack, had), big = m >= 3 || news.length > 0
  check({ type: 'medal', m, key, st, c: C, fresh: true, F, now: w, broke, half, done: true, blank: !w.x && C.def.id !== 'speed' && !C.from && C.rule !== 'keep', same: () => same(dr) })
  if (big) setTimeout(() => { if (C?.key === key && !$('dlg').open) card() }, 1500)
}
// What a medal just set in motion on the campaign map
function called(st, had) {
  const o = [], name = STATES[st], k = metal(st), v = votes()
  if (!had.won && won(st)) { const l = NEAR[st].filter(s => reached(s) && !had.near.includes(s)); o.push(`${name} is yours`); cheer({ first: 1, icon: coinHTML(3, 64, 'flying-flag', { g: 'rays' }), small: 'You won a state', title: `${name}, ${worth(st)} votes`, text: l.length ? `Now open: ${l.map(s => STATES[s]).join(', ')}.` : `That makes ${v}.` }) }
  if (k > had.metal) { o.push(`${name} turned ${NAME[k].toLowerCase()}`); cheer({ first: 1, icon: coinHTML(k, 64, 'jigsaw-piece'), small: had.metal ? 'A whole state, better than before' : 'A whole state, all twelve pieces', title: `${name} turns ${NAME[k].toLowerCase()}`, text: k < 3 ? `Bring every piece up to ${NAME[k + 1].toLowerCase()} and it turns again.` : 'Not many get this far.' }) }
  if (had.votes < 270 && v >= 270) cheer({ first: 1, icon: coinHTML(3, 64, 'congress', { g: 'rays' }), small: 'Two hundred and seventy', title: 'You won the election', text: `${v} electoral votes. There are ${538 - v} left, if you want them all.` })
  if (carried().length > had.pass && carried().length % 5 === 0) cheer({ first: 1, icon: coinHTML(2, 64, 'commercial-airplane'), small: `${carried().length} states won`, title: 'A free pass', text: 'It opens any locked state on the map.' })
  o.push(...unlocked(had)); return o
}
function tied(p, had) { const k = ribbon(p), o = []; if (k > had.pack) { o.push(`The ${p.name} ribbon`); cheer({ first: 1, icon: coinHTML(k, 64, 'ribbon-medal'), small: had.pack ? 'A ribbon, in better metal' : 'You earned a ribbon', title: p.name, text: `Every challenge in the pack, ${NAME[k].toLowerCase()} or better.` }) } o.push(...unlocked(had)); return o }
function unlocked(had) { const l = LOOKS.filter(l => l.id && opened(l) && !had.looks.includes(l.id)); for (const x of l) cheer({ first: 1, icon: coinHTML(3, 64, 'palette'), small: 'A new map look', title: x.name, text: 'It’s in Challenges, under Looks.' }); return l.map(x => `New look: ${x.name}`) }
function same(d) {   // the share of people whose district matches the real map, whatever its number
  const L = d.L, P = d.P, r = d.real?.plan; if (!r || C?.levels === undefined) return 0; const t = new Map(); for (let i = 0; i < L.n; i++) { const k = P.d[i] * 1000 + r.d[i]; t.set(k, (t.get(k) ?? 0) + L.u.pop[0][i]) } const a = new Set(), b = new Set(); let s = 0; for (const [k, v] of [...t].sort((x, y) => y[1] - x[1])) { const x = Math.floor(k / 1000), y = k % 1000; if (!a.has(x) && !b.has(y)) { a.add(x); b.add(y); s += v } } return s / L.total
}
// The button in the bar, which brings the panel back
function badge() { const b = $('bar').querySelector('[data-m=goal]'); if (!b) return; b.hidden = !C; if (C) { const id = `${C.key}${now().m}`; if (b.dataset.of !== id) { b.dataset.of = id; b.innerHTML = `${coinHTML(now().m, 30, C.art)}<span>Goal</span>` } b.setAttribute('aria-pressed', shown); b.setAttribute('aria-label', `${C.name}: ${NAME[now().m]} so far. Show or hide the goal.`) } }
export const toggle = () => { if (!C) return; shown = !shown; shown ? panel() : note(null); badge() }
export const playing = () => C?.key
const line = (ok, t, extra = '') => `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : '○'}</i><span>${t}</span>${extra}</li>`
// The rows for the four metals. got: the best so far. go: which one he's after, and where he stands
export function rungs(c, got, { seen = got, tell, after } = {}) {
  const row = (k, on, body, cls = '') => `<li class="lv ${on ? 'ok' : ''} ${cls}">${coinHTML(on ? k + 1 : 0, 34, c.art)}<span><b>${NAME[k + 1]}</b> ${body}</span></li>`
  return [0, 1, 2].map(k => row(k, got > k, esc(words(c, k)) + (tell?.(k) ?? '') + (after?.(k) ?? ''), tell && k + 1 < got ? 'past' : '')).join('') + (!c.levels[3] || !bright() ? '' : seen >= 3 ? row(3, got > 3, esc(words(c, 3)) + (tell?.(3) ?? '') + (after?.(3) ?? '')) : row(3, false, '<small>Win gold here to see what it takes.</small>'))
}
function panel() {
  const w = now(), r = rec(C.key), c = F.p.c, pieces = c.broken.reduce((a, x) => a + x[1].length, 0), size = C.cap ? F.dev <= C.cap + 1e-9 : F.range <= 10 + 1e-9, eye = C.rule === 'eye' && !w.done, veil = C.rule === 'veil' && !w.done, ready = F.whole && F.joined && (C.rule === 'eye' || size), hints = C.def.hints(X)
  const n = F.p.L.n, blank = !w.s && c.loose.length >= n, rows = !F.whole || !F.joined || !size && C.rule !== 'eye' ? line(F.whole, F.whole ? 'Everyone has a district' : !c.loose.length ? `${Cap(few(c.empty))} ${c.empty === 1 ? 'district is' : 'districts are'} still empty` : !blank ? `${dr.tellOf(c.loose)} left out${c.empty && c.empty < C.n ? `, ${c.empty} ${c.empty === 1 ? 'district' : 'districts'} to go` : ''}` : 'Everyone needs a district', !F.whole && c.loose.length && !blank && c.loose.length < n * .4 ? '<button data-g="loose">Find</button>' : '') + line(F.joined, F.joined ? 'Every district is in one piece' : `${pieces} loose ${pieces === 1 ? 'piece' : 'pieces'}`, F.joined ? '' : '<button data-g="broken">Find</button>') + (C.rule === 'eye' ? '' : line(size && F.whole, C.cap ? `Every district within ${C.cap}% of the right size` : 'Populations within 10% of each other', F.whole && !size ? `<small>${C.cap ? sofar(['dev', C.cap], F) : `now ${F.range.toFixed(1)}%`}</small>` : '')) : line(true, 'Connected and complete')
  const tell = k => k === w.m && ready && !eye && !veil ? `<small>${esc(C.levels[k].filter(g => !met(g, F)).map(g => sofar(g, F)).filter(Boolean).join(', '))}</small>` : '', over = w.done && sealed(), judged = C.rule === 'veil' ? C.def.pack.id === 'sb' ? `The votes are in: ${F.D} Democratic, ${F.R} Republican.` : `The veil is up. Proportionality: ${F.r.proportionality}.` : `You weighed them: ${F.range.toFixed(1)}% between the largest and smallest.`
  note(`<div class="gh game"><h2>${esc(C.name)}</h2><button data-g="hide" aria-label="Hide the goal">–</button></div><p>${esc(C.say)}</p>${C.def.more ? `<p class="${C.def.twist ? 'catch' : 'dim'}">${esc(C.def.more)}</p>` : ''}${paintWith(C, true)}<ul class="goal">${rows}${rungs(C, w.m, { seen: Math.max(w.m, r.m), tell })}</ul>${over ? `<p><b>${judged}</b> ${w.m ? '' : 'No medal this time.'}</p>` : ''}${hints.slice(0, w.h).map((h, i) => `<p class="hint"><b>Hint ${i + 1}.</b> ${esc(h)}</p>`).join('')}<p class="run"><span id="clk">${clockText(w.t)}</span> · ${strokes(w.s)}</p><div class="row">${sealed() && !w.done ? `<button data-g="judge" class="go1 wide" ${ready ? '' : 'disabled'}>${C.rule === 'eye' ? 'Weigh Them' : C.def.pack.id === 'sb' ? 'Count the Votes' : 'Lift the Veil'}</button>` : ''}${over ? '<button data-g="again" class="go1 wide">Start Over</button>' : ''}${w.m ? '<button data-g="card">My Medal</button>' : ''}${w.h < 3 && !over ? `<button data-g="hint">${w.h ? 'Next Hint' : 'Hint'}</button>` : ''}<button data-g="done">Done</button></div>`, n => { n.onclick = act }, 'r')
}
async function act(e) {
  const g = e.target.closest('[data-g]')?.dataset.g; if (!g || !C) return; const w = now()
  if (g === 'hide') toggle(); if (g === 'loose') dr.findLoose(); if (g === 'broken') dr.findBroken(); if (g === 'hint') { w.h++; keepPlay(); panel() } if (g === 'card') card(); if (g === 'again') start(C.key, { fresh: true })
  if (g === 'done') { const k = C.key; await leaveDraw(true); open(/^[A-Z]{2}\./.test(k) ? 'states' : 'packs', k) }
  if (g === 'judge') { w.done = 1; dr.setRule(''); keepPlay(); F = look(); let m = F.whole && F.joined ? medal(C.levels, F) : 0; const r = rec(C.key); r.g = m >= 3 ? (r.g ?? 0) + 1 : 0; if (m >= 3) { F = look(r.g); m = medal(C.levels, F) } if (m) reach(m); dr.color(); dr.refresh(); if (!m) say(C.rule === 'eye' ? `${F.range.toFixed(1)}% apart. No medal this time.` : C.def.pack.id === 'sb' ? `${F.D} Democratic and ${F.R} Republican. No medal this time.` : `Proportionality ${F.r.proportionality}. No medal this time.`) }
}

// ---- the medal card ----
export function card(key = C.key) {
  const c = C?.key === key ? C : find(key), w = C?.key === key ? now() : null, r = rec(key), m = w?.m || r.m, d = c.def.shows, up = fresh && w ? fresh : null, st = c.st, i = STANDARD.findIndex(x => x.id === c.def.id), n = c.std ? count(st) : packCount(c.def.pack), next = m < 3 ? words(c, m) : m === 3 && c.levels[3] ? words(c, 3) : ''
  const time = r.t[m] !== undefined ? `${clockText(up?.t ?? r.t[m])} · ${strokes(up?.s ?? r.s[m])}` : '', k = c.std ? metal(st) : 0, won1 = c.std && won(st)
  const news = !c.std ? `<b>${n} of ${c.def.pack.list.length} in ${esc(c.def.pack.name)}</b><span>${n < c.def.pack.list.length ? `${Cap(few(c.def.pack.list.length - n))} more for the ribbon.` : `The ribbon is yours, in ${NAME[ribbon(c.def.pack)].toLowerCase()}.`}</span>` : k ? `<b>All of ${esc(STATES[st])}, in ${NAME[k].toLowerCase()}</b><span>${k < 4 && (k < 3 || bright()) ? `Bring every piece up to ${NAME[k + 1].toLowerCase()} and it turns again.` : ''}</span>` : `<b>${n} of 12 pieces of ${esc(STATES[st])}</b><span>${won1 ? n === WIN ? `That wins its ${VOTES[st]} electoral votes. You have ${votes()}.` : `Won. ${Cap(few(12 - n))} to go before the whole state turns.` : `${Cap(few(WIN - n))} more ${WIN - n === 1 ? 'wins' : 'win'} it.`}</span>`
  const q = dialog(`<div class="win big m${m}">${coinHTML(m, 190, c.art, { g: 'topo', top: c.name.toUpperCase(), foot: STATES[st].toUpperCase(), live: true, z: 1.2 })}<div><h2>${NAME[m]}</h2><p>${esc(c.name)}, ${esc(STATES[st])}</p>${time ? `<p class="dim">${time}${up?.broke ? ' · <b class="warn">New record</b>' : ''}</p>` : ''}${c.std ? puzzle(st, { tall: 150 }) : band(c.def.pack, ribbon(c.def.pack), 'big')}<p class="gain">${news}</p></div></div>${next ? `<p><b>For ${NAME[m + 1].toLowerCase()}:</b> ${esc(small(next))}.</p>` : ''}<h3>What it shows</h3><p>${esc(d[0])}</p><p class="dim"><a href="${esc(d[2])}" target="_blank" rel="noopener">${esc(d[1])}</a></p><div class="row"><button class="go1" data-x autofocus>${w ? 'Keep Drawing' : 'Close'}</button><button data-pic>Victory Picture</button>${w ? `<button data-all>${c.std ? 'See the Map' : 'More Challenges'}</button>` : ''}</div>`); fresh = null
  if (c.std) mountState(q, null).then(() => { const h = q.querySelector('.plate.st'); if (h?.isConnected && up && up.m > up.old) snap(h, i) })
  q.querySelector('[data-pic]').onclick = () => picture(key); const a = q.querySelector('[data-all]'); if (a) a.onclick = async () => { q.close(); await leaveDraw(true); c.std ? open('campaign') : open('packs', key) }
}
// The part of the picture with land in it
function trim(b) {
  const k = 320 / b.width, w = 320, h = Math.round(b.height * k), v = document.createElement('canvas'), x = v.getContext('2d', { willReadFrequently: true }); v.width = w; v.height = h; x.drawImage(b, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, far = i => Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 36
  let a = w, t = h, r = 0, q = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (far((j * w + i) * 4)) { if (i < a) a = i; if (i > r) r = i; if (j < t) t = j; if (j > q) q = j } if (r <= a || q <= t) return [0, 0, b.width, b.height]
  a = Math.max(0, a - 3); t = Math.max(0, t - 3); return [a / k, t / k, Math.min(b.width - a / k, (r - a + 6) / k), Math.min(b.height - t / k, (q - t + 6) / k)]
}
// His map, his medal and his numbers on one image
export async function picture(key) {
  $('dlg').close(); if (C?.key !== key) { const b = (await maps.all()).find(m => m.id === mapId('best', key)); if (!b) return; await start(key, { from: b }) }
  const c = C, m = now().m || rec(key).m, r = rec(key), sm = await import('./statemap.js'), wasShown = shown, A = await load('js/art.json'); shown = false; note(null); badge(); await new Promise(f => setTimeout(f, 700)); const shot = await createImageBitmap(await sm.portrait(1600, 1000, 165, 100, 70)); shown = wasShown; if (shown) panel(); badge()
  const W = 1600, H = 1000, v = document.createElement('canvas'), x = v.getContext('2d'), L = LOOKS.find(l => l.id === S.set.look) ?? LOOKS[0], ink = L.ink ?? '#f2f2f2', soft = L.soft ?? '#b9b9b9'; v.width = W; v.height = H; await Promise.all(['64px Head', '30px Cabin'].map(f => document.fonts.load(f))).catch(() => 0)
  const tile = document.createElement('canvas'); tile.width = tile.height = 1; tile.getContext('2d', { willReadFrequently: true }).drawImage(shot, 4, 4, 1, 1, 0, 0, 1, 1); const [R, G, B] = tile.getContext('2d').getImageData(0, 0, 1, 1).data; x.fillStyle = L.live ? `rgb(${R},${G},${B})` : L.back ?? '#000'; x.fillRect(0, 0, W, H); const all = L.live, [cx, cy, cw, ch] = all ? [0, 0, shot.width, shot.height] : trim(shot), k = all ? Math.max(W / cw, H / ch) : Math.min((W - 120) / cw, (H - 280) / ch), w = cw * k, h = ch * k; x.drawImage(shot, cx, cy, cw, ch, (W - w) / 2, all ? (H - h) / 2 : 155 + (H - 280 - h) / 2, w, h)
  if (all) { for (const [y0, y1] of [[0, 300], [H, H - 190]]) { const g = x.createLinearGradient(0, y0, 0, y1); for (let i = 0; i <= 8; i++) { const t = i / 8; g.addColorStop(t, L.back + Math.round(200 * (1 - t * t * (3 - 2 * t))).toString(16).padStart(2, '0')) } x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)) } }
  x.textBaseline = 'alphabetic'; x.fillStyle = ink; x.font = '64px Head, serif'; x.fillText(c.name, 60, 92); x.fillStyle = soft; x.font = '30px Cabin, sans-serif'; x.fillText(c.where, 62, 134); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 18; x.shadowOffsetY = 8; x.drawImage(coin(specOf({ k: m, a: c.art, g: 'topo', z: 1.2, top: c.name.toUpperCase(), foot: STATES[c.st].toUpperCase() }, A), 200, 1.5), W - 236, 24, 200, 200); x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetY = 0
  const when = r.d[m] ? new Date(r.d[m] + 'T12:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '', bits = [`${NAME[m]}: ${words(c, m - 1)}`, r.t[m] !== undefined ? `${clockText(r.t[m])}, ${strokes(r.s[m])}` : '', when].filter(Boolean)
  x.fillStyle = ink; const t = bits.join('  ·  '); let q = 30; do x.font = `${q}px Cabin, sans-serif`; while (x.measureText(t).width > W - 330 && --q > 16); x.fillText(t, 60, H - 40); x.textAlign = 'right'; x.font = '34px Head, serif'; x.fillStyle = soft; x.fillText('WarPig', W - 60, H - 40)
  const blob = await new Promise(f => v.toBlob(f, 'image/png')), url = URL.createObjectURL(blob), file = `${c.name}, ${STATES[c.st]}.png`, send = new File([blob], file, { type: 'image/png' }), can = navigator.canShare?.({ files: [send] })
  const d = dialog(`<h2>Victory picture</h2><img src="${url}" alt="${esc(`${c.name}, ${STATES[c.st]}: ${NAME[m]}`)}" style="width:100%;border-radius:6px"><div class="row"><button class="go1" id="k">Save</button>${can ? '<button id="sh">Share</button>' : ''}<button data-x>Close</button></div>`)
  d.querySelector('#k').onclick = () => save(file, blob); if (can) d.querySelector('#sh').onclick = () => navigator.share({ files: [send] }).catch(() => 0); d.addEventListener('close', () => URL.revokeObjectURL(url), { once: true })
}

// ---- today's challenge: the same for everyone, worked out from the date, so it needs no internet. It's open even where he hasn't been yet ----
export function daily(day = today()) {   // never the same one two days running
  const d = new Date(day + 'T12:00'); d.setDate(d.getDate() - 1); const k = drawn(day); return k === drawn(today(d)) ? drawn(day, '+') : k
}
const DRAW = 'warm shape split mirror close blue red voice quiet speed experts'.split(' ')
function drawn(day, more = '') {
  let h = 2166136261; for (const c of 'warpig' + day + more) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const roll = n => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h % n }; for (let i = 0; i < 5; i++) roll(7)
  const sun = new Date(day + 'T12:00').getDay() === 0 || day.endsWith('12-25'), B = book.states, small = Object.keys(B).filter(s => B[s].n <= 14 && B[s].lv === 'congress' && B[s].n > 2)
  if (sun) { const od = PACKS[0].list.filter(d => d.id !== 'forty'), i = roll(od.length + DRAW.length); return i < od.length ? `od.${od[i].id}` : `VA.${DRAW[i - od.length]}` }   // Sundays and Christmas are Virginia's
  if (roll(4) === 0) { const l = PACKS.slice(1).flatMap(p => p.list.map(d => `${p.id}.${d.id}`)); return l[roll(l.length)] } return `${small[roll(small.length)]}.${DRAW[roll(DRAW.length)]}`
}
// ---- words someone else wrote ----
export const secrets = l => { for (const s of l) hide(s); keepPlay() }
