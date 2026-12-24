// Playing a challenge: the panel beside the map, medals, records, his best maps, and the screen that holds it all.
import { S, STATES, load, maps, play, keepPlay, today, mapId, hide } from './model.js'
import { $, esc, num, dialog, note, say, save, cheer } from './ui.js'
import { go, startDraw, leaveDraw, drawPart } from './app.js'
import { STANDARD, PACKS, few } from './course.js'
import { facts, medal, read, sofar, met, sound, PRES } from './goals.js'
import { land, unrle, rle } from './plan.js'
import { check, medalSVG, inState, inPack, platinum, GROUPS, tile, level } from './badges.js'
import { LOOKS, open as opened, wear } from './looks.js'

export const NAME = ['No medal', 'Bronze', 'Silver', 'Gold', 'Platinum']
let book; const levels = async () => book ??= await load('js/levels.json')
const DEF = new Map([...STANDARD.map(d => [d.id, d]), ...PACKS.flatMap(p => p.list.map(d => [`${p.id}.${d.id}`, { ...d, pack: p }]))])
const PARTS = { VA: ['county or city', 'counties and cities'], LA: ['parish', 'parishes'], AK: ['borough', 'boroughs'] }, RATE = ['Proportionality', 'Competitiveness', 'Minority', 'Compactness', 'Splitting']
const chamber = (st, lv) => lv === 'upper' ? st === 'NE' ? 'legislative' : 'state Senate' : ['AZ', 'ID', 'NJ', 'WA'].includes(st) ? 'legislative' : ['VA', 'MD', 'WV'].includes(st) ? 'House of Delegates' : ['CA', 'NV', 'NY', 'WI'].includes(st) ? 'Assembly' : 'state House'
export const clockText = s => { const p = n => String(n).padStart(2, '0'), h = Math.floor(s / 3600); return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}` }
const rec = k => play.c[k] ?? { m: 0, t: {}, s: {}, d: {} }, strokes = n => `${num(n)} ${n === 1 ? 'stroke' : 'strokes'}`

// A challenge with its levels and wording for one state. key: VA.shape, or od.ridge for a pack
export function find(key, B = book) {
  const std = /^[A-Z]{2}\./.test(key), [a, b] = key.split('.'), def = DEF.get(std ? b : key), st = std ? a : def?.st, s = B.states[st]; if (!def || !s) return null
  const m = std && b === 'marathon' ? s.march : null, p = std ? null : B.packs[key]; if (!std && !p) return null
  const n = m?.n ?? def.n ?? s.n, lv = m?.lv ?? def.lv ?? s.lv, cap = m?.cap ?? def.cap ?? (def.lv ? 0 : s.cap), whole = !m && n === s.n && lv === s.lv, [county, counties] = PARTS[st] ?? ['county', 'counties'], v = s.v
  const w = { st, state: STATES[st], n, lv, v, mix: s.mix, cube: s.mix ** 3 / (s.mix ** 3 + (100 - s.mix) ** 3) * 100, t: Math.round(n * v / 100 - 1e-6), county, counties, chamber: chamber(st, lv), comp: whole ? s.comp : undefined, split: whole ? s.split : m?.split ?? p?.split, mino: whole ? s.mino : undefined, spl: whole ? s.real[4] : undefined, real: s.alias ? 'the computer’s map' : 'the real map', no: s.no, races: s.races, weak: RATE[s.real.indexOf(Math.min(...s.real))], ...def.words }
  const L4 = std ? s.levels[b] : p.levels; w.topM = L4[0][0][0] === 'top'; w.torn = L4[0][0][0] === 'spl'; w.same = L4[0][0][0] === 'bell'; w.near = L4[0][0][0] === 'off'; w.sure = L4[0][0][0] === 'win' && L4[0][0][2] === n && L4[0][0][3] >= 0; w.shy = L4[0].some(g => g[0] === 'win' && g[3] < 0)
  return { key, std, def, st, n, lv, cap, w, levels: L4, real: s.real, rule: def.rule ?? '', name: def.name, place: std ? STATES[st] : `${def.pack.name} · ${STATES[st]}`, where: `${STATES[st]}, ${n} ${lv === 'congress' || lv === 'other' ? '' : chamber(st, lv) + ' '}districts`, say: def.say(w) }
}
const small = t => t[0].toLowerCase() + t.slice(1), words = (c, k) => c.levels[k].map((g, i) => { const t = read(g, c.w); return i ? small(t) : t }).join(', plus ')
const uses = (c, l) => c.levels.some(v => v.some(g => l.includes(g[0]))), HAND = ['time', 'strokes'], SEATS = ['win', 'either', 'close', 'seats', 'off', 'safe', 'packed', 'crack', 'dummy', 'bell', 'egap'], BLEND = ['beat', 'sum', 'prop', 'bias', 'cube']
const base = c => c.rule === 'eye' ? 'Every map also needs connected districts, with nobody left out.' : `Every map also needs connected districts, nobody left out, and ${c.cap ? `every district within ${c.cap}% of the right size` : 'populations within 10% of each other'}.`

// ---- starting one ----
export async function start(key, o = {}) {
  const c = find(key, await levels()), id = mapId('now', key); shutScreen(); $('dlg').close(); if (S.draw) await leaveDraw(); if (S.st !== c.st) await go(c.st)
  const kept = o.fresh || o.from ? null : (await maps.all().catch(() => [])).find(m => m.id === id && m.n === c.n), L = await land(c.st).catch(() => null); if (!L) return dialog(`<h2>${STATES[c.st]} isn’t on this computer yet</h2><p>Its precincts need the internet the first time. Check the connection, then try again.</p><div class="row"><button data-x>OK</button></div>`)
  if (!kept) { play.now[key] = { t: 0, s: 0, h: 0, u: 0, m: 0, ...(o.from ? { x: 1 } : {}) }; play.life.n = (play.life.n ?? 0) + 1 }
  if (key === daily()) play.now[key].day = today(); play.now[key].at = Date.now(); keepPlay()   // today's counts however he gets to it
  const map = kept ?? { id, ch: key, name: `${c.name}, ${STATES[c.st]}`, st: c.st, level: c.lv, n: c.n, a: o.from ? o.from.a : c.def.id === 'speed' ? broken(c, L) : [L.n, 0], names: {}, colors: {}, locked: [], created: Date.now(), updated: Date.now(), vote: PRES }
  await startDraw({ map, kept: !!kept })
}
function broken(c, L) { const s = book.states[c.st], a = unrle(s.base ?? L.u.maps[s.key]); let i = 0; for (let j = 0; j < s.fix.length; j += 2) { i += s.fix[j]; a[i] = s.fix[j + 1] } return rle(a) }

// ---- while he draws ----
let C = null, dr = null, F = null, timer = 0, shown = false, best = null, X = null, wait = 0, fresh = null
const now = () => play.now[C.key] ??= { t: 0, s: 0, h: 0, u: 0, m: 0, x: 1 }
export async function attach() {
  const key = S.draw?.ch; if (!key) return; detach(); const c = find(key, await levels()); if (!c || S.draw?.ch !== key) return; C = c; dr = await drawPart(); const L = dr.L, fips = L.byCounty.map(l => L.u.ids[l[0]].slice(0, 5))
  C.idx = c.def.set?.map(f => fips.indexOf(f)).filter(i => i >= 0); best = (await maps.all().catch(() => [])).find(m => m.id === mapId('best', key)) ?? null; if (C?.key !== key) return
  X = { w: c.w, ...insight(L, c.n) }; if (!now().done) dr.setRule(C.rule); dr.onChange.add(watch); dr.onStroke.add(stroke); dr.onStop.push(detach); timer = setInterval(beat, 1000); shown = true; watch(true)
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
  if (!C || S.draw?.ch !== C.key) return; const P = dr.P, w = now(); if (!P) return
  F = facts(P, { real: C.real, cap: C.cap, time: w.t, strokes: w.s, set: C.idx })
  if (!sealed()) { const m = sound(F) ? medal(C.levels, F) : 0; if (m) reach(m, first === true) }
  if (shown) panel(); badge()
}
const sealed = () => C.rule === 'veil' || C.rule === 'eye'   // these are judged once, when he says so
function stroke(s, kind) {
  if (!C) return; const w = now(), l = play.life, d = today(); w.at = Date.now()
  if (kind === 'undo') { w.u++; if (w.u === 50) check({ type: 'undo', now: w }) }
  else { w.s++; l.s = (l.s ?? 0) + 1; const pop = dr.L.u.pop[0]; let q = 0; for (const i of s.keys()) q += pop[i]; l.q = (l.q ?? 0) + q; if (!play.days.includes(d)) play.days.push(d); if (w.s === 1 || w.s % 20 === 0) check({ type: 'stroke' }) }
  keepPlay()
}
function beat() {
  if (!C || document.hidden || $('dlg').open || !$('play').hidden || S.draw?.ch !== C.key) return; const w = now(); if (w.done) return; w.t++; play.life.sec = (play.life.sec ?? 0) + 1
  const e = $('clk'); if (e) e.textContent = clockText(w.t); if (w.t % 10 === 0) keepPlay(); if (shown && C.levels.some(l => l.some(g => g[0] === 'time' && g[1] === w.t))) watch()
}
// He has reached medal m on this map
function reach(m, quiet) {
  const w = now(), r = rec(C.key), up = m > w.m, rank = C.def.rank?.(F) ?? 0, d = today(); let broke = false
  if (up) {
    for (let k = w.m + 1; k <= m; k++) { if (!w.x) for (const [o, v] of [[r.t, w.t], [r.s, w.s]]) { if (o[k] !== undefined && v < o[k]) broke = true; if (!(o[k] <= v)) o[k] = v } r.d[k] ??= d }
    if (w.b === undefined) w.b = w.t; if (!w.m) play.life.f = (play.life.f ?? 0) + 1; fresh = { m, old: r.m, broke, t: w.t, s: w.s }; w.m = m; r.m = Math.max(r.m, m); play.c[C.key] = r; if (w.day) play.daily[w.day] = Math.max(play.daily[w.day] ?? 0, m); keepPlay()
  }
  if (!best || m > best.medal || m === best.medal && rank > (best.rank ?? -1e99)) { clearTimeout(wait); const c = JSON.parse(JSON.stringify(S.draw)), key = C.key; best = { ...c, a: rle(dr.P.d), id: mapId('best', key), medal: m, rank, updated: Date.now() }; const b = best; wait = setTimeout(() => maps.put(b).catch(() => 0), up ? 0 : 900) }
  if (!up || quiet) return
  cheer({ icon: medalSVG(m, 64), small: `${C.name}, ${STATES[C.st]}`, title: m === 4 ? 'Platinum' : NAME[m], text: m === 4 ? 'You found the secret rank.' : m < 3 ? `Next: ${small(words(C, m))}.` : broke ? 'A new record.' : 'That’s the top of the list.' })
  const speed = C.def.id === 'speed', key = C.key
  check({ type: 'medal', m, fresh: true, F, now: w, broke, done: true, blank: !w.x && !speed, same: () => same(dr) }); if (m >= 3) setTimeout(() => { if (C?.key === key && !$('dlg').open) card() }, 1500)
}
function same(d) {   // the share of people whose district matches the real map, whatever its number
  const L = d.L, P = d.P, r = d.real?.plan; if (!r || C?.levels === undefined) return 0; const t = new Map(); for (let i = 0; i < L.n; i++) { const k = P.d[i] * 1000 + r.d[i]; t.set(k, (t.get(k) ?? 0) + L.u.pop[0][i]) } const a = new Set(), b = new Set(); let s = 0; for (const [k, v] of [...t].sort((x, y) => y[1] - x[1])) { const x = Math.floor(k / 1000), y = k % 1000; if (!a.has(x) && !b.has(y)) { a.add(x); b.add(y); s += v } } return s / L.total
}
// The button in the bar, which brings the panel back
function badge() { const b = $('bar').querySelector('[data-m=goal]'); if (!b) return; b.hidden = !C; if (C) { b.innerHTML = `${medalSVG(now().m, 24)}<span>Goal</span>`; b.setAttribute('aria-pressed', shown); b.setAttribute('aria-label', `${C.name}: ${NAME[now().m]} so far. Show or hide the goal.`) } }
export const toggle = () => { if (!C) return; shown = !shown; shown ? panel() : note(null); badge() }
export const playing = () => C?.key
const line = (ok, t, extra = '') => `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : '○'}</i><span>${t}</span>${extra}</li>`
function panel() {
  const w = now(), c = F.p.c, plat = platinum(), pieces = c.broken.reduce((a, x) => a + x[1].length, 0), size = C.cap ? F.dev <= C.cap + 1e-9 : F.range <= 10 + 1e-9, eye = C.rule === 'eye' && !w.done, veil = C.rule === 'veil' && !w.done, ready = F.whole && F.joined && (C.rule === 'eye' || size), hints = C.def.hints(X)
  const left = F.p.L.n - c.loose.length, rows = !F.whole || !F.joined || !size && C.rule !== 'eye' ? line(F.whole, F.whole ? 'Everyone has a district' : left ? `${num(c.loose.length)} ${c.loose.length === 1 ? 'precinct' : 'precincts'} left out${c.empty && c.empty < C.n ? `, ${c.empty} ${c.empty === 1 ? 'district' : 'districts'} to go` : ''}` : 'Everyone needs a district', !F.whole && left && c.loose.length < F.p.L.n * .4 ? '<button data-g="loose">Find</button>' : '') + line(F.joined, F.joined ? 'Every district is in one piece' : `${pieces} loose ${pieces === 1 ? 'piece' : 'pieces'}`, F.joined ? '' : '<button data-g="broken">Find</button>') + (C.rule === 'eye' ? '' : line(size && F.whole, C.cap ? `Every district within ${C.cap}% of the right size` : 'Populations within 10% of each other', F.whole && !size ? `<small>${C.cap ? sofar(['dev', C.cap], F) : `now ${F.range.toFixed(1)}%`}</small>` : '')) : line(true, 'Connected and complete')
  const rung = k => { const got = w.m > k, l = C.levels[k], next = k === w.m; return `<li class="lv ${got ? 'ok' : ''} ${k + 1 < w.m ? 'past' : ''}">${medalSVG(got ? k + 1 : 0, 30)}<span><b>${NAME[k + 1]}</b> ${esc(words(C, k))}${next && ready && !eye && !veil ? `<small>${esc(l.filter(g => !met(g, F)).map(g => sofar(g, F)).filter(Boolean).join(', '))}</small>` : ''}</span></li>` }
  const over = w.done && sealed()
  note(`<div class="gh game"><h2>${esc(C.name)}</h2><button data-g="hide" aria-label="Hide the goal">–</button></div><p>${esc(C.say)}</p>${C.def.more ? `<p class="dim">${esc(C.def.more)}</p>` : ''}<ul class="goal">${rows}${[0, 1, 2].map(rung).join('')}${plat ? w.m === 4 ? rung(3) : `<li class="lv">${medalSVG(0, 30)}<span><b>Platinum</b> <small>It’s a secret. Go past gold.</small></span></li>` : ''}</ul>${over ? `<p><b>${C.rule === 'veil' ? `The veil is up. Proportionality: ${F.r.proportionality}.` : `You weighed them: ${F.range.toFixed(1)}% between the largest and smallest.`}</b> ${w.m ? '' : 'No medal this time.'}</p>` : ''}${hints.slice(0, w.h).map((h, i) => `<p class="hint"><b>Hint ${i + 1}.</b> ${esc(h)}</p>`).join('')}<p class="run"><span id="clk">${clockText(w.t)}</span> · ${strokes(w.s)}</p><div class="row">${sealed() && !w.done ? `<button data-g="judge" class="go1 wide" ${ready ? '' : 'disabled'}>${C.rule === 'veil' ? 'Lift the Veil' : 'Weigh Them'}</button>` : ''}${over ? '<button data-g="again" class="go1 wide">Start Over</button>' : ''}${w.m ? '<button data-g="card">My Medal</button>' : ''}${w.h < 3 && !over ? `<button data-g="hint">${w.h ? 'Next Hint' : 'Hint'}</button>` : ''}<button data-g="done">Done</button></div>`, n => { n.onclick = act }, 'r')
}
async function act(e) {
  const g = e.target.closest('[data-g]')?.dataset.g; if (!g || !C) return; const w = now()
  if (g === 'hide') toggle(); if (g === 'loose') dr.findLoose(); if (g === 'broken') dr.findBroken(); if (g === 'hint') { w.h++; keepPlay(); panel() } if (g === 'card') card(); if (g === 'again') start(C.key, { fresh: true })
  if (g === 'done') { const k = C.key; await leaveDraw(true); open(/^[A-Z]{2}\./.test(k) ? 'states' : 'packs', k) }
  if (g === 'judge') { w.done = 1; dr.setRule(''); keepPlay(); F = facts(dr.P, { real: C.real, cap: C.cap, time: w.t, strokes: w.s, set: C.idx }); const m = F.whole && F.joined ? medal(C.levels, F) : 0; if (m) reach(m); dr.color(); dr.refresh(); if (!m) say(C.rule === 'veil' ? `Proportionality ${F.r.proportionality}. No medal this time.` : `${F.range.toFixed(1)}% apart. No medal this time.`) }
}

// ---- the medal card ----
function card(key = C.key) {
  const c = C?.key === key ? C : find(key), w = C?.key === key ? now() : null, r = rec(key), m = w?.m || r.m, d = c.def.shows, up = fresh && w ? fresh : null, next = m < 3 ? words(c, m) : ''
  const time = r.t[m] !== undefined ? `${clockText(up?.t ?? r.t[m])} · ${strokes(up?.s ?? r.s[m])}` : ''
  const q = dialog(`<div class="win m${m}">${medalSVG(m, 104)}<div><h2>${m === 4 ? 'Platinum' : NAME[m]}</h2><p>${esc(c.name)}, ${esc(STATES[c.st])}</p>${time ? `<p class="dim">${time}${up?.broke ? ' · <b class="warn">New record</b>' : ''}</p>` : ''}</div></div>${m === 4 ? `<p>Gold is the best rank on the list. This one isn’t on it. ${esc(words(c, 3))}${uses(c, HAND) ? '. That takes a practiced hand.' : ' is close to the best any map can do.'}</p>` : ''}${next ? `<p><b>For ${NAME[m + 1].toLowerCase()}:</b> ${esc(small(next))}.</p>` : ''}<h3>What it shows</h3><p>${esc(d[0])}</p><p class="dim"><a href="${esc(d[2])}" target="_blank" rel="noopener">${esc(d[1])}</a></p><div class="row"><button class="go1" data-x autofocus>${w ? 'Keep Drawing' : 'Close'}</button><button data-pic>Victory Picture</button>${w ? '<button data-all>More Challenges</button>' : ''}</div>`); fresh = null
  q.querySelector('[data-pic]').onclick = () => picture(key); const a = q.querySelector('[data-all]'); if (a) a.onclick = async () => { q.close(); await leaveDraw(true); open(c.std ? 'states' : 'packs', key) }
}
// The part of the picture with land in it
function trim(b) {
  const k = 320 / b.width, w = 320, h = Math.round(b.height * k), v = document.createElement('canvas'), x = v.getContext('2d', { willReadFrequently: true }); v.width = w; v.height = h; x.drawImage(b, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, far = i => Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 36
  let a = w, t = h, r = 0, q = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (far((j * w + i) * 4)) { if (i < a) a = i; if (i > r) r = i; if (j < t) t = j; if (j > q) q = j } if (r <= a || q <= t) return [0, 0, b.width, b.height]
  a = Math.max(0, a - 3); t = Math.max(0, t - 3); return [a / k, t / k, Math.min(b.width - a / k, (r - a + 6) / k), Math.min(b.height - t / k, (q - t + 6) / k)]
}
// His map, his medal and his numbers on one image
async function picture(key) {
  $('dlg').close(); if (C?.key !== key) { const b = (await maps.all()).find(m => m.id === mapId('best', key)); if (!b) return; await start(key, { from: b }) }
  const c = C, m = now().m || rec(key).m, r = rec(key), sm = await import('./statemap.js'), was = shown; shown = false; note(null); badge(); await new Promise(f => setTimeout(f, 700)); const shot = await createImageBitmap(await sm.sharp()); shown = was; if (shown) panel(); badge()
  const W = 1600, H = 1000, v = document.createElement('canvas'), x = v.getContext('2d'), L = LOOKS.find(l => l.id === S.set.look) ?? LOOKS[0], ink = L.ink ?? '#f2f2f2', soft = L.soft ?? '#b9b9b9'; v.width = W; v.height = H; await Promise.all(['64px Head', '30px Cabin'].map(f => document.fonts.load(f))).catch(() => 0)
  x.fillStyle = L.back ?? '#000'; x.fillRect(0, 0, W, H); const [cx, cy, cw, ch] = trim(shot), k = Math.min((W - 120) / cw, (H - 280) / ch), w = cw * k, h = ch * k; x.drawImage(shot, cx, cy, cw, ch, (W - w) / 2, 155 + (H - 280 - h) / 2, w, h)
  const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `data:image/svg+xml,${encodeURIComponent(medalSVG(m, 480))}` })
  x.textBaseline = 'alphabetic'; x.fillStyle = ink; x.font = '64px Head, serif'; x.fillText(c.name, 60, 92); x.fillStyle = soft; x.font = '30px Cabin, sans-serif'; x.fillText(c.where, 62, 134); if (img) x.drawImage(img, W - 190, 24, 130, 156)
  const when = r.d[m] ? new Date(r.d[m] + 'T12:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '', bits = [`${NAME[m]}: ${words(c, m - 1)}`, r.t[m] !== undefined ? `${clockText(r.t[m])}, ${strokes(r.s[m])}` : '', when].filter(Boolean)
  x.fillStyle = ink; const t = bits.join('  ·  '); let q = 30; do x.font = `${q}px Cabin, sans-serif`; while (x.measureText(t).width > W - 330 && --q > 16); x.fillText(t, 60, H - 40); x.textAlign = 'right'; x.font = '34px Head, serif'; x.fillStyle = soft; x.fillText('WarPig', W - 60, H - 40)
  const blob = await new Promise(f => v.toBlob(f, 'image/png')), url = URL.createObjectURL(blob), file = `${c.name}, ${STATES[c.st]}.png`, send = new File([blob], file, { type: 'image/png' }), can = navigator.canShare?.({ files: [send] })
  const d = dialog(`<h2>Victory picture</h2><img src="${url}" alt="${esc(`${c.name}, ${STATES[c.st]}: ${NAME[m]}`)}" style="width:100%;border-radius:6px"><div class="row"><button class="go1" id="k">Save</button>${can ? '<button id="sh">Share</button>' : ''}<button data-x>Close</button></div>`)
  d.querySelector('#k').onclick = () => save(file, blob); if (can) d.querySelector('#sh').onclick = () => navigator.share({ files: [send] }).catch(() => 0); d.addEventListener('close', () => URL.revokeObjectURL(url), { once: true })
}

// ---- today's challenge: the same for everyone, worked out from the date, so it needs no internet ----
export function daily(day = today()) {   // never the same one two days running
  const d = new Date(day + 'T12:00'); d.setDate(d.getDate() - 1); const k = drawn(day); return k === drawn(today(d)) ? drawn(day, '+') : k
}
function drawn(day, more = '') {
  let h = 2166136261; for (const c of 'warpig' + day + more) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const roll = n => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h % n }; for (let i = 0; i < 5; i++) roll(7)
  const sun = new Date(day + 'T12:00').getDay() === 0 || day.endsWith('12-25'), B = book.states, small = Object.keys(B).filter(s => B[s].n <= 14 && B[s].lv === 'congress' && B[s].n > 2), std = STANDARD.filter(d => d.id !== 'marathon')
  if (sun) { const od = PACKS[0].list.filter(d => d.id !== 'forty'), i = roll(od.length + std.length); return i < od.length ? `od.${od[i].id}` : `VA.${std[i - od.length].id}` }   // Sundays and Christmas are Virginia's
  if (roll(4) === 0) { const l = PACKS.slice(1).flatMap(p => p.list.map(d => `${p.id}.${d.id}`)); return l[roll(l.length)] } return `${small[roll(small.length)]}.${std[roll(std.length)].id}`
}

// ---- the screen ----
let tab = 'today', st = 'VA', from = null
const box = $('play')
export async function open(t, key) { await levels(); if (typeof t === 'string') tab = t; if (key && /^[A-Z]{2}\./.test(key)) st = key.slice(0, 2); else if (S.st && !key) st = S.st; from = document.activeElement; box.hidden = false; show(); if (key) box.querySelector(`[data-c="${key}"]`)?.scrollIntoView({ block: 'center' }) }
export function shutScreen() { if (box.hidden) return false; box.hidden = true; box.textContent = ''; from?.focus?.(); return true }
const dots = m => { const n = platinum() ? 4 : 3; return `<span class="dots" aria-label="${NAME[m]}">${Array.from({ length: n }, (_, i) => `<i class="${m > i ? 'm' + (i + 1) : ''}"></i>`).join('')}</span>` }
const row = (key, where) => { const c = find(key); if (!c) return ''; const r = rec(key), w = play.now[key], k = r.m; return `<button class="ch" data-c="${key}">${medalSVG(k, 40)}<span><b>${esc(c.name)}</b><small>${k ? `${where ? `${STATES[c.st]} · ` : ''}${NAME[k]}${r.t[k] !== undefined ? ` in ${clockText(r.t[k])}, ${strokes(r.s[k])}` : ''}` : w?.s ? `${where ? `${STATES[c.st]} · ` : ''}Started, ${strokes(w.s)}` : esc(c.std ? '' : STATES[c.st])}</small></span>${dots(k)}</button>` }
const sums = () => { const n = [1, 2, 3, 4].map(k => Object.values(play.c).filter(c => c.m === k).length); return n.map((x, i) => x || i < 3 ? `<span>${medalSVG(x ? i + 1 : 0, 34)}<b>${x}</b> ${NAME[i + 1].toLowerCase()}</span>` : '').join('') }
const VIEW = {
  today() {
    const d = today(), key = daily(d), c = find(key), done = play.daily[d], l = Object.entries(play.now).filter(([k, w]) => w.s && w.m < 3 && k !== key && find(k)).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0)).slice(0, 4)
    return `<div class="two"><div><div class="hero"><small>Today’s challenge · ${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</small><h2>${esc(c.name)}</h2><p><b>${esc(c.where)}</b></p><p>${esc(c.say)}</p>${done ? `<p>${medalSVG(done, 30)} ${NAME[done]} today. Come back tomorrow for a new one, or keep going.</p>` : ''}<div class="row"><button class="go1" data-day="${key}">${play.now[key]?.day === d && play.now[key].s ? 'Keep Going' : 'Play'}</button><button data-c="${key}">See the Levels</button></div></div></div><div><h3>Your medals</h3><div class="sums">${sums()}</div>${l.length ? `<h3>Pick up where you left off</h3>${l.map(([k]) => row(k, true)).join('')}` : `<h3>How it works</h3><p>Every state has the same twelve challenges, with levels set for that state. The packs hold the odd ones.</p><p>Your progress, records and best maps are kept in this browser. Save Everything to a File, under the map button, takes them with you.</p><div class="row"><button data-tab="states">Start With Virginia</button></div>`}</div></div>`
  },
  states() {
    const all = Object.keys(STATES).sort((a, b) => (b === 'VA') - (a === 'VA') || STATES[a].localeCompare(STATES[b])), s = book.states[st]
    return `<div class="split"><div class="pick" role="group" aria-label="State">${all.map(k => { const n = inState(k); return `<button data-st="${k}" aria-pressed="${k === st}"><span>${STATES[k]}</span><small>${n ? `${n} of 12` : ''}</small><i class="track">${STANDARD.map(d => `<u class="m${rec(`${k}.${d.id}`).m}"></u>`).join('')}</i></button>` }).join('')}</div><div class="have"><h2>${STATES[st]}</h2><p class="dim">${s.lv === 'congress' ? `${s.n} House districts` : `One House seat, so these use the ${s.n} state Senate districts`}${s.alias ? `. Vermont’s real Senate districts elect one to three senators each, so there’s no equal map to beat. The computer drew one` : ''}.</p><div class="list">${STANDARD.map(d => row(`${st}.${d.id}`)).join('')}</div></div></div>`
  },
  packs: () => `<div class="packs">${PACKS.map(p => `<section><h2>${esc(p.name)}</h2><p class="dim">${esc(p.about)} ${inPack(p)} of ${p.list.length} done.</p><div class="list">${p.list.map(d => row(`${p.id}.${d.id}`)).join('')}</div></section>`).join('')}</div>`,
  awards() {
    const mine = play.secret.filter(s => s.d), left = play.secret.length - mine.length, first = mine.length ? `<section><h2>Just for you</h2><p class="dim">Someone wrote these for you.${left ? ` ${left === 1 ? 'One is' : `${few(left)[0].toUpperCase() + few(left).slice(1)} are`} still hidden.` : ''}</p><div class="tiles">${mine.map(s => tile({ id: '', name: s.t, text: s.m, kind: 'heart', levels: 1 }, 1)).join('')}</div></section>` : ''
    return first + GROUPS.map(([n, l]) => { const have = l.filter(b => level(b)).length, L = n === 'Hidden' ? [...l].sort((a, b) => level(b) - level(a)) : l; return `<section><h2>${n}</h2><p class="dim">${n === 'Hidden' ? `${have} of ${l.length} found. No clues.` : `${have} of ${l.length} earned.`}</p><div class="tiles">${L.map(b => tile(b)).join('')}</div></section>` }).join('')
  },
  looks: () => `<p class="dim">A look changes the map’s colors, borders and brush. The parties keep their colors.</p><div class="gallery">${LOOKS.map(l => { const o = opened(l), on = (S.set.look || '') === l.id; return `<button data-look="${l.id}" ${o ? '' : 'disabled'} aria-pressed="${on}">${l.art()}<b>${esc(l.name)}</b><small>${on ? 'In use' : o ? 'Tap to use' : esc(l.need())}</small></button>` }).join('')}</div>`,
}
function show(keepTop) {
  const top = keepTop ? box.querySelector('.in')?.scrollTop ?? 0 : 0, side = box.querySelector('.pick')?.scrollTop ?? 0
  box.innerHTML = `<div class="ph"><h2>Challenges</h2><div class="set" role="tablist">${[['today', 'Today'], ['states', 'States'], ['packs', 'Packs'], ['awards', 'Achievements'], ['looks', 'Looks']].map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}" aria-controls="playIn" tabindex="${tab === k ? 0 : -1}">${t}</button>`).join('')}</div><button data-shut aria-label="Close challenges">✕</button></div><div class="in ${tab}" id="playIn" role="tabpanel">${VIEW[tab]()}</div>`
  box.querySelector('.in').scrollTop = top; const p = box.querySelector('.pick'); if (p) { p.scrollTop = side; if (!keepTop) p.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }) }
}
box.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key], l = e.target.closest('[role=tablist]') && [...box.querySelectorAll('[data-tab]')]; if (!k || !l) return; e.preventDefault(); tab = l[(l.indexOf(e.target) + k + l.length) % l.length].dataset.tab; show(); box.querySelector(`[data-tab=${tab}]`).focus() })
box.addEventListener('click', e => {
  const b = e.target.closest('button')?.dataset; if (!b) return
  if ('shut' in b) shutScreen(); else if (b.tab) { tab = b.tab; show() } else if (b.st) { st = b.st; show(true); box.querySelector('.have')?.scrollTo?.(0, 0) } else if (b.day) { const w = play.now[b.day]; w?.s && w.day !== today() ? sheet(b.day) : start(b.day, { fresh: w?.day !== today() }) } else if (b.c) sheet(b.c); else if (b.look !== undefined) { wear(b.look); show(true) }
})
// A second tap for anything that can't be taken back
const sure = (b, t = 'Sure?') => { if (b.textContent === t) return true; b.textContent = t; return false }
// What a challenge asks, before he starts it
function sheet(key) {
  const c = find(key), r = rec(key), w = play.now[key], plat = platinum(), rung = k => `<li class="lv">${medalSVG(r.m > k ? k + 1 : 0, 32)}<span><b>${NAME[k + 1]}</b> ${esc(words(c, k))}${r.m > k && r.t[k + 1] !== undefined ? `<small>${clockText(r.t[k + 1])} · ${strokes(r.s[k + 1])}</small>` : ''}</span></li>`
  const going = w?.s || w?.m, d = dialog(`<h2>${esc(c.name)}</h2><p class="dim">${esc(c.where)}</p><p>${esc(c.say)}</p>${c.def.more ? `<p>${esc(c.def.more)}</p>` : ''}<ul class="goal">${[0, 1, 2].map(rung).join('')}${plat ? r.m === 4 ? rung(3) : `<li class="lv">${medalSVG(0, 32)}<span><b>Platinum</b> It’s a secret. Go past gold.</span></li>` : ''}</ul><p class="dim">${base(c)}${uses(c, SEATS) ? ' Seats use the 2020 vote for president.' : uses(c, BLEND) ? ' The party scores use a blend of the 2016 to 2020 elections.' : ''}</p>${r.m ? `<h3>What it shows</h3><p>${esc(c.def.shows[0])}</p><p class="dim"><a href="${esc(c.def.shows[2])}" target="_blank" rel="noopener">${esc(c.def.shows[1])}</a></p>` : ''}<div class="row stick"><button class="go1" data-go autofocus>${going ? 'Keep Going' : r.m ? 'Play Again' : 'Play'}</button>${going ? '<button data-new>Start Over</button>' : ''}${r.m ? '<button data-best>My Best Map</button><button data-pic>Victory Picture</button>' : ''}<button data-x>Close</button></div>`)
  d.querySelector('[data-go]').onclick = () => start(key, { fresh: !going }); const n = d.querySelector('[data-new]'); if (n) n.onclick = () => sure(n) && start(key, { fresh: true })
  const busy = w?.s && !w.done && (w.m ?? 0) < r.m, pic = d.querySelector('[data-pic]'); if (pic) pic.onclick = () => (!busy || sure(pic, 'Replace My Unfinished Map?')) && picture(key)
  const b = d.querySelector('[data-best]'); if (b) b.onclick = async () => { if (busy && !sure(b, 'Replace My Unfinished Map?')) return; const m = (await maps.all().catch(() => [])).find(x => x.id === mapId('best', key)); if (!m) return say('That map isn’t in this browser'); await start(key, { from: m }) }
}

// ---- words someone else wrote ----
export const secrets = l => { for (const s of l) hide(s); keepPlay() }
export { check }
