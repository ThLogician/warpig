// The screen itself: top bar, slider, hover box, opening and closing states, editing results.
import { S, STATES, YEARS, LAST, REDREW, SHADE, VERSION, RELEASED, ready, need, got1, wanted, races, how, seats, fill, lead, tipping, shift, put, back, keep, load, dateText, dayOf, congress, id, maps, tidy, tidyEdits, play, joinPlay, hide } from './model.js'
import { $, esc, num, menuButton, menuOpen, shut, dialog, say, note, open, again, during, chip } from './ui.js'
import * as side from './side.js'
import * as us from './national.js'
import { put as dress, light, big } from './looks.js'
import { icon } from './icons.js'
addEventListener('blocked', () => chip('WarPig is open in another tab from before an update. Close that tab so your maps can load.'))
let sm, draw, extra                                              // big parts load only when they're needed
// The last few errors, kept for a problem report. They stay on this computer
const slip = t => { try { const l = JSON.parse(localStorage.warpigLog || '[]'); l.push(`${new Date().toLocaleString()}: ${String(t).slice(0, 300)}`); localStorage.warpigLog = JSON.stringify(l.slice(-12)) } catch { /* private window */ } }
addEventListener('error', e => slip(`${e.message} (${(e.filename ?? '').split('/').pop()}:${e.lineno})`)); addEventListener('unhandledrejection', e => { if (!(e.reason instanceof Told)) slip(e.reason?.stack?.split('\n').slice(0, 3).join(' ') ?? e.reason) })
const mapPart = async () => { sm ??= await import('./statemap.js'); await sm.setup(); return sm }
export const drawPart = async () => { draw ??= await import('./draw.js'); return draw }
const extras = async () => { extra ??= await import('./extras.js'); return extra }
const game = () => import('./play.js')
let lean, wired; const leaning = () => lean?.showing()   // precinct shading while exploring

// ---- the hover box ----
const H = $('hover'); let now = null, keys = {}
const bar = (name, n, total, p) => `<div class="bar" style="background:linear-gradient(90deg,${SHADE[p]?.[1] ?? '#6C6E74'} ${n / total * 100}%,${SHADE[p]?.[3] ? SHADE[p][3] + '66' : '#8a8a9266'} 0)"><span>${esc(name)}</span><span>${keys.shift ? num(n) : (n / total * 100).toFixed(2) + '%'}</span></div>`
export function card([st, d]) {
  const list = races(st)
  if (d === null) {
    const c = seats(st), w = c.D === c.R ? null : c.D > c.R ? 'D' : 'R'
    return `<b>${STATES[st]}</b><span class="m ${w ?? ''}">${S.cmp ? `${c.D} toward D, ${c.R} toward R` : c.D === c.R ? `Tied ${c.D}\u2013${c.R}` : `${w === 'D' ? 'Democrats' : 'Republicans'} ${Math.max(c.D, c.R)}\u2013${Math.min(c.D, c.R)}`}</span><div class="sq4">${list.map(r => `<i class="${r.flip && S.set.flips ? 'fl' : ''}" style="background:${fill(r)}">${r.d || 'AL'}</i>`).join('')}</div>`
  }
  const r = list.find(x => x.d === d) ?? (list.length === 1 ? list[0] : null); if (!r) return `<b>${id(st, d)}</b><em>No result for this seat</em>`
  const head = r.off ? 'Not up' : r.diff ? `${lead(r.m)} shift` : r.edited ? lead(r.m) : r.m === null ? r.how === 'p' ? r.who : `${r.who}, no opponent` : `${r.who} +${Math.abs(r.m).toFixed(1)}`
  return `<b>${id(st, r.d)}</b><span class="m ${r.m > 0 || r.only === 'D' ? 'D' : r.m < 0 || r.only === 'R' ? 'R' : ''}">${esc(head)}</span>${r.edited || r.off ? '<em>Changed on your map</em>' : r.total > 1 ? `<em style="font-style:normal">${keys.shift ? 'Votes' : r.pair ? 'Two-party voteshare' : 'Voteshare'}</em>` + r.c.filter(c => !r.pair || c[2] === 'D' || c[2] === 'R').map(c => bar(c[1], c[3], r.pair || r.total, c[2])).join('') : ''}${!(r.edited || r.off) && how(r) ? `<em>${how(r)}</em>` : ''}${S.year === 2026 && REDREW.includes(st) ? '<em>New district lines since 2024</em>' : ''}${r.flip ? '<em>Changed parties since the last election</em>' : ''}`
}
export function hover(a, e, pin) {
  if (H.classList.contains('pin') && !pin && a) return
  if (!a) { if (!pin && H.classList.contains('pin') && e !== 'force') return; H.hidden = true; H.className = ''; now = null; return }
  const key = a.join() + keys.shift; if (now !== key || pin) { H.innerHTML = card(a) + (pin ? `<div class="go">${S.st ? '' : '<button data-go class="go1">Open</button>'}<button data-no aria-label="Close">\u2715</button></div>` : `<em>${S.st ? 'Shift to show votes' : 'Click to expand'}</em>`); now = key; H.dataset.a = a.join() }
  H.hidden = false; H.className = pin ? 'pin' : ''; const w = H.offsetWidth, h = H.offsetHeight
  H.style.left = `${Math.max(4, Math.min(e.clientX + (pin ? -w / 2 : 10), innerWidth - w - 6))}px`; H.style.top = `${Math.max(4, pin ? (e.clientY - h - 24 < 60 ? e.clientY + 24 : e.clientY - h - 24) : Math.min(e.clientY + 10, innerHeight - h - 6))}px`
}
H.addEventListener('click', e => { if (e.target.closest('[data-go]')) { const st = H.dataset.a.split(',')[0]; hover(null, 'force'); go(st) } else if (e.target.closest('[data-no]')) { hover(null, 'force'); us.mark() } })

// ---- draw what's on screen ----
let turn = 0, good = [S.year, S.cmp]
export async function paint() {
  const me = ++turn; if (!wanted().filter(y => y >= YEARS[0]).every(got1)) { try { await during(need(...wanted())) } catch { if (me === turn) { [S.year, S.cmp] = good; say('That election needs the internet the first time') } else return } if (me !== turn) return } good = [S.year, S.cmp]
  $('bYear').textContent = `\u2019${String(S.year).slice(2)}`; $('bLevel').textContent = S.st ?? 'US'; $('bLevel').setAttribute('aria-label', `State: ${STATES[S.st] ?? 'United States'}`); $('bYear').setAttribute('aria-label', S.draw ? 'Votes for this map' : `Election: ${S.year}`); address(); $('bSource').textContent = S.draw ? `Drawing: ${S.draw.name}` : S.cmp ? 'Comparing' : S.src === 'mine' ? 'My Results Map' : 'Past Elections'; $('bSource').setAttribute('aria-label', `Map source: ${$('bSource').textContent}`)
  $('date').value = YEARS.indexOf(S.year); $('dateText').textContent = dateText(S.year); $('date').setAttribute('aria-valuetext', dateText(S.year))
  const words = (b, t) => { $(b).querySelector('.w').textContent = t; $(b).setAttribute('aria-label', t) }
  words('bCopy', S.draw ? 'Save' : S.edit ? 'Save' : S.src === 'mine' ? 'Edit' : 'Copy'); words('bMargins', S.edit || S.draw ? 'Shift' : 'Margins'); words('bSettings', 'Settings'); words('bCompare', 'Compare')
  $('bName').hidden = $('kept').hidden = !S.draw; if (S.draw) return draw?.refresh()
  side.results(); info(); S.st ? await stateLines() : await us.paint(); keep()
}
function info() {
  const box = $('info'); if (S.st) { const c = seats(S.st); box.innerHTML = `<h2>${STATES[S.st]}</h2><div class="dim">${S.cmp ? `${dateText(S.cmp)} to ${dateText(S.year)}` : `${c.D} Democratic, ${c.R} Republican`}</div><p style="margin:10px 0"><button class="go1" id="toDraw" style="min-height:44px;width:100%">Draw districts</button></p>${S.drew?.st === S.st ? resumeRow() : ''}`; $('toDraw').onclick = () => startDraw() }
  else box.innerHTML = S.edit ? `<b>Editing results.</b> Open a state, or show districts, then ${S.edit === 'margin' ? 'click a district to give it to the selected party.' : 'click a district to type each side\u2019s share.'} Ctrl + Z undoes.` : (S.src === 'mine' ? 'Your changes start from this year\u2019s real results.' : '') + (S.drew ? resumeRow() : ''); const b = $('resume'); if (b) b.onclick = resume
}
const agoText = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 1440 ? `${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? 'hour' : 'hours'} ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }
const resumeRow = () => `<button id="resume">Pick up where you left off<small>${esc(S.drew.n)}, ${STATES[S.drew.st]}, ${agoText(S.drew.t)}</small></button>`
export async function resume() { const m = S.drew && await maps.one(S.drew.id).catch(() => null); if (!m) { S.drew = null; keep(); await paint(); return say('That drawing was deleted') } hover(null, 'force'); if (S.st !== m.st) await go(m.st); await startDraw({ map: m, kept: true }); return true }
let shownLines = ''
async function stateLines() {
  const st = S.st, g = await us.lines(st); if (S.st !== st || !g) return
  const m = await mapPart(), k = st + congress(S.year); if (S.st !== st) return
  if (shownLines !== k) {
    const list = races(st), only = list.length === 1
    m.set('area', { ...g, features: g.features.map(f => ({ ...f, id: undefined, properties: { d: only ? list[0].d : f.properties.d } })) }); m.set('lines', g)
    const all = await us.whole(st); if (S.st !== st) return
    const first = !shownLines.startsWith(st)
    m.land(all); if (first) { m.fit(all, st); m.ground(st) }
    m.names(g.features.map(f => ({ t: String(only ? list[0].d || 'AL' : f.properties.d), at: m.spot(f.geometry), size: m.size(f.geometry) }))); shownLines = k
  }
  const fl = []; for (const r of races(st)) { m.paint(r.d, fill(r)); if (r.flip && S.set.flips && !S.cmp) fl.push(r.d) }
  m.map.setFilter('flip', ['in', ['get', 'd'], ['literal', fl.length ? fl : [-1]]]); m.map.setFilter('flip2', ['in', ['id'], ['literal', fl.length ? fl : [-1]]]); sharpen()
}
// Close up, today's districts are drawn exactly, block by block, from the Census Bureau's own list
let exact = ''; const blur = () => { exact = ''; sm?.precise(null) }
async function sharpen() {
  const st = S.st, y = S.year; if (!st || S.draw || sm.flying() || sm.map.getZoom() < 8) return; const k = st + congress(y); if (exact === k) return; if (exact) sm.precise(null); exact = k; if (y < 2022) return
  try {
    const { ask } = await import('./ask.js'), [o, t, z] = await Promise.all([load(`data/official/${st}.json`), ask({ do: 'base', st }), import('./shape.js')]), key = y < 2024 && o.c2022 ? 'c2022' : y > 2024 && REDREW.includes(st) ? 'c2026' : o.c2021 ? 'c2021' : 'c2024', x = o[key], { unrle } = await import('./plan.js'); if (x?.b) await ask({ do: 'few', st, key, units: Object.keys(x.b).map(Number), quiet: 1 }).catch(() => 0); if (exact !== k || S.draw) return
    const list = races(st), edge = z.trace(t, () => 0, 1); sm.precise(st, x ? Uint16Array.from(unrle(x.a)) : new Uint16Array(t.n).fill(list[0].d), Object.entries(x?.b ?? {}).map(([u, r]) => ({ u: +u, d: Uint16Array.from(unrle(r)) })), { type: 'MultiPolygon', coordinates: z.shapeOf(edge, 0).map(p => [p[0]]) })
  } catch { if (exact === k) exact = '' }   // offline: the light shapes stay
}

// ---- opening and closing a state ----
// State maps need 3D graphics. Without them he's told why, and stays on the national map, which needs none.
let able; const graphics = () => able ??= (() => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } })()
class Told extends Error {}   // he has already seen a message, so nothing else needs to say more
addEventListener('unhandledrejection', e => { if (e.reason instanceof Told) e.preventDefault() })
async function stay(why) {
  S.st = null; document.body.classList.remove('instate'); $('us').style.display = ''; $('state').hidden = true; if (!closing) history.replaceState(null, '', home()); await paint()
  dialog(why ? `<h2>That state didn\u2019t open</h2><p>${esc(why)}</p><p>Check the connection, then try again.</p><div class="row"><button data-x>OK</button></div>` : '<h2>This browser can\u2019t open a state</h2><p>State maps draw real terrain, which needs 3D graphics (WebGL 2). This browser has them turned off or doesn\u2019t have them. The national map still works here.</p><p>On a Mac or PC, open Chrome\u2019s Settings, choose System, turn on \u201CUse graphics acceleration when available,\u201D then relaunch. On a Chromebook, restart it and install any update.</p><div class="row"><button data-x>OK</button></div>'); throw new Told()
}
export async function go(st) {
  if (st && !graphics()) await stay()
  hover(null, 'force'); us.mark(); lean?.explore(false); blur(); if (S.draw) await leaveDraw(); const from = S.st; S.st = st; note(null); $('view').hidden = true
  document.body.classList.toggle('instate', !!st); $('us').style.display = st ? 'none' : ''; $('state').hidden = !st
  if (st) { shownLines = ''; await during(mapPart()).catch(e => stay(/webgl/i.test(e.message) ? '' : e.message)); hooks(); sm.look(); if (!wired) { wired = true; sm.map.on('moveend', () => { sharpen(); address() }) } } else if (sm) { sm.stopFlight(); sm.set('extra'); sm.set('other'); if (sm.is3d()) sm.solid(false) }
  // one step of history while a state is open, so the Back button or a back swipe closes it instead of leaving
  if (st && !from && !history.state?.in) { history.replaceState(null, '', home()); history.pushState({ in: 1 }, '', '#' + st) } else if (st) history.replaceState(history.state, '', '#' + st); else if (history.state?.in) { closing = true; history.back() } else history.replaceState(null, '', home())
  try { await during(paint()) } catch (e) { if (!st || e instanceof Told) throw e; await stay(/fetch|network|json/i.test(e.message) ? `${STATES[st]} isn\u2019t on this computer yet, and it needs the internet the first time.` : e.message) }
}
function under(p) {   // which district is at this point: answered from the lines themselves, so it works in 3D too
  const f = sm.map.queryRenderedFeatures([p.x, p.y], { layers: sm.colored() })[0]; return f ? f.properties.d ?? f.id : null
}
export function hooks() {
  const at = p => { const r = $('map').getBoundingClientRect(); return { clientX: r.left + p.x, clientY: r.top + p.y } }, on = sm.on; for (const k in on) delete on[k]
  sm.controls.drawing = false; $('map').className = ''; for (const k of ['units', 'pieces', 'blocks', 'city']) sm.see(k, false); for (const k of ['mesh', 'fine']) sm.edge(k, false); sm.fills(true)
  let was = null; const pick = d => { if (d === was) return; was = d; sm.map.setFilter('pick', ['==', ['get', 'd'], d ?? -1]) }
  on.hover = p => { if (leaning()) return lean.under(p); const d = under(p); pick(d); hover(d === null ? null : [S.st, d], at(p)) }; on.leave = () => { if (leaning()) return lean.away(); pick(null); hover(null) }
  on.tap = p => { if (leaning()) return lean.under(p); const d = under(p); pick(d); if (d === null) return hover(null, 'force'); if (S.edit) return edit([S.st, d], at(p)); if (sm.controls.kind !== 'mouse' && sm.controls.kind !== 'trackpad') hover([S.st, d], at(p), true) }
  on.hold = p => { if (leaning()) return lean.under(p); const d = under(p); if (d !== null) hover([S.st, d], at(p), true) }
}

// ---- editing results ----
const STEPS = () => [S.margins.safe, S.margins.likely, S.margins.lean, .1]
function edit([st, d], e) {
  const r = races(st).find(x => x.d === d) ?? races(st)[0], k = id(st, r.d), m = r.m ?? (r.w === 'D' ? 100 : -100), s = S.pick === 'D' ? 1 : -1
  if (keys.alt && keys.shift) put(k, r.off ? undefined : 'off')
  else if (keys.shift || S.edit === 'share') return ask(k, r, m)
  else if (!S.pick) put(k, 0)
  else { const steps = STEPS(), at = Math.sign(m) === s && r.edited ? steps.findIndex(x => Math.abs(m) >= x - 1e-6) : -1; put(k, s * steps[(at + 1) % 4]) }
  paint(); hover([st, r.d], e); void m
}
function ask(k, r, m) {
  const share = S.edit === 'share', D = (100 + m) / 2
  dialog(`<h2>${k}</h2><form method="dialog"><label>${share ? 'Democratic share, two-party (%)' : `Margin in points (above 0 is Democratic, below 0 is Republican)`}<input id="v" type="number" step="0.1" value="${share ? D.toFixed(1) : m.toFixed(1)}" autofocus></label><div class="row"><button class="go1" value="ok">Save</button><button value="reset">Use the real result</button><button value="no">Cancel</button></div></form>`, d => { d.onclose = () => { if (d.returnValue === 'ok') { const v = +d.querySelector('#v').value; if (isFinite(v)) put(k, Math.max(-100, Math.min(100, share ? v * 2 - 100 : v))) } else if (d.returnValue === 'reset') put(k, undefined); d.onclose = null; d.returnValue = ''; paint() } })
}
function startEdit(kind) { S.src = 'mine'; S.cmp = null; S.edit = kind; const t = side.tally(Object.keys(STATES).flatMap(races)), n = a => a.reduce((x, y) => x + y); S.pick = n(t.R) > n(t.D) ? 'R' : 'D'; paint() }
export async function startDraw(o) { if (!S.st) { const l = dialog(`<h2>Draw districts</h2><label>State<select id="w">${Object.entries(STATES).map(([k, n]) => `<option value="${k}" ${k === 'VA' ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div class="row"><button class="go1" id="k">Open</button><button data-x>Cancel</button></div>`); l.querySelector('#k').onclick = async () => { const s = l.querySelector('#w').value; l.close(); await go(s); startDraw(o) }; return } S.edit = null; S.cmp = null; hover(null, 'force'); lean?.explore(false); blur(); await (await during(drawPart())).start(S.st, o) }
export async function leaveDraw(all, back) { await draw.stop(all); if (!back) history.replaceState(history.state, '', S.st ? '#' + S.st : home()); shownLines = ''; hooks(); await paint() }
const home = () => location.pathname + location.search
// The address keeps the election, the place and the view, so a copied link opens on the same map
let noting; export function address(now) {
  clearTimeout(noting); if (S.draw) return; const say1 = () => `${home()}${S.st || S.year !== LAST || S.cmp || S.set.national === 'districts' ? `#${S.st ?? 'US'}-${S.year}${S.cmp ? `-vs-${S.cmp}` : ''}${!S.st && S.set.national === 'districts' ? '-districts' : ''}${S.st && sm?.map && !sm.flying() ? sm.whereAt() : ''}` : ''}`
  if (now) return say1(); noting = setTimeout(() => { if (S.draw || closing) return; const a = say1(); if (a !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', a) }, 400)
}
export function setLines(k) { shownLines = k }

// ---- the top bar ----
const year = y => { S.year = Math.max(1976, Math.min(LAST, y)); if (S.cmp && S.cmp >= S.year) S.cmp = S.year > 1976 ? S.year - 2 : null; hover(null, 'force'); paint() }
$('bLogo').onclick = () => about()
let closing = false
addEventListener('popstate', async () => {
  if (closing) { closing = false; return } if (!$('play').hidden || !$('book').hidden) { $('play').hidden ? (await import('./law.js')).shut() : (await game()).shutScreen(); if (S.st) history.pushState({ in: 1 }, '', S.draw ? '#d=' + S.draw.id : '#' + S.st); return } if (history.state?.in || location.hash.length > 1) return        // a new link: hashchange opens it
  if (S.draw) { await leaveDraw(false, true); history.pushState({ in: 1 }, '', '#' + S.st) } else if (S.st) go(null)
})
menuButton($('bLevel'), () => [{ t: 'United States', on: !S.st, go: () => go(null) }, { t: 'Virginia', on: S.st === 'VA', go: () => go('VA') }, ...Object.entries(STATES).filter(([k]) => k !== 'VA').map(([k, n], i) => ({ t: n, cut: !i, on: S.st === k, go: () => go(k) }))], () => S.draw || go(S.st ? null : 'VA'))
menuButton($('bYear'), () => S.draw ? draw.voteMenu() : [...YEARS].reverse().map(y => ({ t: y, on: S.year === y, go: () => year(y) })), () => S.draw || year(S.year > 1976 ? S.year - 2 : LAST))
const sources = () => [{ i: '\u{1F5F3}\uFE0F', t: 'Past Elections', s: `1976 to ${LAST}`, on: S.src === 'past' && !S.draw, go: async () => { if (S.draw) await leaveDraw(); S.src = 'past'; S.edit = null; paint() } }, { i: '\u{1F4DD}', t: 'My Results Map', s: `${Object.keys(S.edits).length} changed`, on: S.src === 'mine' && !S.draw, off: !Object.keys(S.edits).length, go: async () => { if (S.draw) await leaveDraw(); S.src = 'mine'; paint() } }, { i: '\u{1F5FA}\uFE0F', t: 'My Drawings\u2026', cut: true, go: library }, { i: '\u2795', t: 'New Drawing\u2026', go: () => startDraw({ ask: true }) }, { i: '\u{1F4C2}', t: 'Open a File\u2026', go: () => $('file').click() }]
menuButton($('bSource'), sources, () => S.draw || sources()[S.src === 'past' && Object.keys(S.edits).length ? 1 : 0].go())
menuButton($('bMargins'), () => S.draw ? draw.shiftMenu() : S.edit ? [
  ...[1, 5, 15].map(n => ({ t: `Shift All +${n}`, s: `toward ${S.pick ?? 'D'}`, stay: true, off: !S.st && S.set.national === 'totals' && false, go: () => move(n) })),
  { html: '<span>Shift by</span><input type="number" step="0.1" aria-label="Points to shift">', bind: e => e.querySelector('input').onkeydown = v => { if (v.key === 'Enter') { move(+v.target.value); shut() } } }, { t: 'Shift by Tipping Point', s: lead(tipping()), cut: true, go: () => { shift(-tipping(), Object.keys(STATES)); paint() } }, { t: 'Undo', cut: true, off: !S.undo.length, stay: true, go: () => { back(); paint() } }]
  : [['safe', 'Safe'], ['likely', 'Likely'], ['lean', 'Lean']].map(([k, n]) => ({ html: `<span style="border-left:18px solid ${SHADE.D[{ safe: 1, likely: 2, lean: 3 }[k]]};border-right:18px solid ${SHADE.R[{ safe: 1, likely: 2, lean: 3 }[k]]};padding:0 8px">${n}</span><input type="number" min="0" max="100" step="0.5" value="${S.margins[k]}">`, bind: e => e.querySelector('input').onchange = v => { S.margins[k] = Math.max(0, +v.target.value || 0); paint() } })).concat([{ t: 'Standard 15, 5, 1', cut: true, on: S.margins.safe === 15, go: () => preset(15, 5, 1) }, { t: 'Alternate 5, 3, 1', on: S.margins.safe === 5 && S.margins.likely === 3, go: () => preset(5, 3, 1) }]))
const move = n => { shift((S.pick === 'R' ? -1 : 1) * n, S.st ? [S.st] : Object.keys(STATES)); paint() }, preset = (a, b, c) => { S.margins = { safe: a, likely: b, lean: c }; paint() }
const pickSet = (k, name, opts, then) => ({ i: SIGN[k], t: name, s: opts.find(o => o[0] === S.set[k])?.[1], stay: true, go: () => { S.set[k] = opts[(opts.findIndex(o => o[0] === S.set[k]) + 1) % opts.length][0]; keep(); sm?.map && sm.look(); then?.(); paint(); menuOpen() ? again(settings()) : open($('bSettings'), settings()) } })
const slide = (k, name, min, max, step, unit) => ({ html: `<span><em aria-hidden="true">${{ height: '\u{1F3D4}\uFE0F', strength: '\u{1F3A8}' }[k] ?? ''}</em>${name}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${S.set[k]}" aria-label="${name}"><small>${S.set[k]}${unit}</small>`, bind: e => e.querySelector('input').oninput = v => { S.set[k] = +v.target.value; e.querySelector('small').textContent = S.set[k] + unit; keep(); sm?.map && sm.look() } })
const YN = [[1, 'Shown'], [0, 'Hidden']]
const ART = {
  relief: '<rect width="44" height="30" rx="4" fill="#7b7d85"/><path d="M0 24 10 11l7 8 9-14 18 19v6H0z" fill="#5b5d64"/><path d="m26 5 6 6-5 1-3-3zM10 11l3 3-4 1z" fill="#c9cbd2"/>',
  streets: '<rect width="44" height="30" rx="4" fill="#f4f2ed"/><path d="M0 0h15v12H0z" fill="#c8e6c0"/><path d="M27 30c2-7 9-9 17-9v9z" fill="#a4d2ec"/><path d="M0 16 44 9M17 0l6 30M32 0l3 22" stroke="#cbc5ba" stroke-width="4"/><path d="M0 16 44 9M17 0l6 30M32 0l3 22" stroke="#fff" stroke-width="2.600"/><path d="M0 26 30 0" stroke="#d9953a" stroke-width="4.600"/><path d="M0 26 30 0" stroke="#fbc570" stroke-width="3"/>',
  topo: '<rect width="44" height="30" rx="4" fill="#6f955b"/><path d="M8 30C6 16 16 6 28 8s14 12 12 22z" fill="#a9a866"/><path d="M15 30c-1-9 5-15 13-14s8 8 7 14z" fill="#bd9a5e"/><path d="M8 30C6 16 16 6 28 8s14 12 12 22M15 30c-1-9 5-15 13-14s8 8 7 14M21 30c0-5 3-8 7-7s4 4 3 7M2 26C1 10 14 0 30 2" fill="none" stroke="#4d3a22" stroke-width="1" opacity=".7"/>'
}
const BACK = [['relief', 'Relief', 'mountains only'], ['streets', 'Streets', 'roads and places'], ['topo', 'Topographic', 'heights and contours']]; export const back0 = () => S.set.topo ? 'topo' : S.set.streets ? 'streets' : 'relief', backdrop = k => { if (sm?.map) sm.backdrop(k); else { S.set.topo = k === 'topo' ? 1 : 0; S.set.streets = k === 'streets' ? 1 : 0; keep() } }
const SIGN = { houses: '\u{1F3D9}\uFE0F', national: '\u{1F1FA}\u{1F1F8}', seats: '\u{1F9EE}', flips: '\u{1F504}', date: '\u{1F4C5}' }
// N turns the population numbers on and off: the ones he last used, or all four levels
function numbers() { const all = ['popC', 'popT', 'popP', 'popB'], on = all.filter(k => S.set[k]); if (on.length) { S.set.popWas = on.join(); for (const k of on) S.set[k] = 0 } else { const was = S.set.popWas.split(',').filter(k => all.includes(k)); for (const k of was.length ? was : all) S.set[k] = 1 } keep(); sm.look(); draw?.relist(); say(on.length ? 'Population numbers off' : 'Population numbers on. Zoom in for precincts and blocks') }
const settings = () => [...(S.draw ? [] : [pickSet('national', 'National View', [['totals', 'Show Totals'], ['districts', 'Show Districts']]), pickSet('seats', 'Seat Totals', [['state', 'Selected State'], ['all', 'All Seats']]), pickSet('flips', 'Flip States', YN), pickSet('date', 'Date Format', [[0, 'MM/DD/YYYY'], [1, 'DD/MM/YYYY'], [2, 'YYYY/MM/DD']])]),
  ...(S.st ? [{ i: '\u{1F5FA}\uFE0F', t: 'Background Map', s: BACK.find(b => b[0] === back0())[1], cut: !S.draw, stay: true, go: () => { backdrop(BACK[(BACK.findIndex(b => b[0] === back0()) + 1) % 3][0]); draw?.relist(); again(settings()) } }, pickSet('houses', '3D Buildings', YN), slide('height', 'Height in 3D', 1, 5, .5, 'x'), slide('strength', 'Color Strength', 40, 100, 2, '%'), { i: '\u{1F465}', t: 'Population Numbers', s: ['popC', 'popT', 'popP', 'popB'].some(k => S.set[k]) ? 'Shown' : 'Hidden', stay: true, go: () => { numbers(); again(settings()) } }] : []),
  { i: '\u2699\uFE0F', t: 'All Settings\u2026', cut: true, go: () => prefs() }]
export const prefs = async topic => (await import('./prefs.js')).settings(topic)
export const openPicker = () => $('file').click(), help = async () => (await import('./help.js')).keys()
// Something in Settings changed, here or in another tab: put it on screen everywhere
export async function settled() { dress(); if (sm?.map) sm.look(); if (S.draw) draw.recount(); lean?.again(); await paint(); draw?.relist() }
addEventListener('settled', () => settled())
// What Show Me opens, from the list of what's new
export async function play1(k) { if (k === 'settings') return prefs('look'); if (k === 'keys') return help(); return prefs(k) }
menuButton($('bSettings'), settings, () => prefs())
menuButton($('bCompare'), () => S.draw ? draw.compareMenu() : [{ html: 'Color each seat by how far it moved', tag: 'p' }, ...(S.cmp ? [{ t: 'Stop Comparing', go: () => { S.cmp = null; paint() } }] : []), ...YEARS.filter(y => y < S.year).reverse().map((y, i) => ({ t: `${y} to ${S.year}`, cut: !i, on: S.cmp === y, go: () => { S.src = 'past'; S.edit = null; S.cmp = y; paint() } }))])
menuButton($('bCopy'), () => S.draw ? [{ t: 'Save and Close', go: () => leaveDraw(true) }, { t: 'New Drawing\u2026', go: () => startDraw({ ask: true }) }] : [...(S.edit ? [{ t: 'Done Editing', go: () => { S.edit = null; paint() } }] : []), { t: 'Edit by margin', on: S.edit === 'margin', go: () => startEdit('margin') }, { t: 'Edit by voteshare', on: S.edit === 'share', go: () => startEdit('share') }, { t: 'Draw districts', cut: true, go: () => startDraw() }, ...(Object.keys(S.edits).length ? [{ t: 'Share My Results Map', cut: true, go: async () => { const u = `${location.origin}${location.pathname}#r=${S.year}.${btoa(JSON.stringify(S.edits)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')}`; copy(u) } }, { t: 'Clear My Results Map', go: () => { S.edits = {}; S.undo = []; S.src = 'past'; S.edit = null; paint() } }] : [])])
menuButton($('bMaps'), () => [...(S.drew && S.draw?.id !== S.drew.id ? [{ t: 'Last Drawing', s: S.drew.n.length > 22 ? S.drew.n.slice(0, 21) + '\u2026' : S.drew.n, go: resume }] : []), { t: 'My Drawings\u2026', go: library }, { t: 'Open a File\u2026', cut: true, go: openPicker }, { t: 'Save Everything to a File', go: backup }, { t: 'Automatic Backups\u2026', go: () => prefs('backup') }])
$('bName').innerHTML = icon('pencil'); $('bName').onclick = () => draw?.nameMap()
addEventListener('saved', e => { const k = $('kept'); k.innerHTML = icon(e.detail ? 'saved' : 'saving'); k.title = e.detail ? 'Saved on this computer' : 'Saving'; k.setAttribute('aria-label', k.title) })
$('bMaps').innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/></svg>'
menuButton($('bExplore'), () => [['Fly Over Virginia', fly], ['Virginia Through Time', 'tour'], ['Challenges', async () => (await game()).open()], ['Rules Checker', 'rules'], ['Election Night', 'night'], ['Class Report', 'report'], ['What-If Systems', 'whatif']].map(([t, f]) => ({ t, go: async () => typeof f === 'string' ? (await extras())[f]() : f() })))
export const copy = async (t, why = 'The whole map is inside the link. Nothing was uploaded.') => { try { await navigator.clipboard.writeText(t); dialog(`<h2>Link copied</h2><p>${why}</p><div class="row"><button data-x>OK</button></div>`) } catch { dialog(`<h2>Copy this link</h2><label>Link<input readonly value="${esc(t)}"></label><div class="row"><button data-x>OK</button></div>`) } }
$('party').onclick = e => { const p = e.target.closest('[data-p]')?.dataset.p; if (p && S.edit) { S.pick = S.pick === p ? null : p; paint() } }

// ---- the slider ----
$('date').min = 0; $('date').max = YEARS.length - 1; $('date').step = 1; $('ticks').innerHTML = YEARS.map((_, i) => `<i style="left:${i / (YEARS.length - 1) * 100}%"></i>`).join('')
$('date').oninput = e => year(YEARS[+e.target.value])

// ---- round buttons ----
$('mClose').onclick = () => S.draw ? leaveDraw() : go(null); $('mIn').onclick = () => sm.zoom(1.7, null, 120); $('mOut').onclick = () => sm.zoom(1 / 1.7, null, 120); $('mFit').onclick = () => sm.goHome(); $('m3d').onclick = () => sm.solid(!sm.is3d()); $('mNorth').onclick = () => sm.north(); $('mLean').onclick = shadePrecincts
menuButton($('mTopo'), () => [{ html: 'Background map', tag: 'p' }, ...BACK.map(([k, t, s]) => ({ html: `<svg viewBox="0 0 44 30" aria-hidden="true">${ART[k]}</svg><span>${t}<small>${s}</small></span>`, tag: 'button', bind: e => { e.className = 'back'; e.setAttribute('role', 'menuitemradio'); e.setAttribute('aria-checked', back0() === k); e.onclick = () => { backdrop(k); shut() } } }))])
async function shadePrecincts() { if (S.draw) return draw.leanView(); if (S.edit || S.cmp) { S.edit = null; S.cmp = null; await paint() } hover(null, 'force'); lean ??= await import('./lean.js'); await lean.explore() }

// ---- keyboard ----
const typing = e => { const { tagName: t, type: k, isContentEditable } = e.target; return /SELECT|TEXTAREA/.test(t) || isContentEditable || t === 'INPUT' && (k === 'checkbox' || k === 'radio' ? /^( |Arrow)/.test(e.key) : k !== 'range') }
addEventListener('keydown', e => {
  keys.shift = e.shiftKey; keys.alt = e.altKey; if (typing(e) || $('dlg').open) return
  if (!$('play').hidden) { if (e.key === 'Escape') game().then(p => p.shutScreen()); return }
  if (!$('book').hidden) { if (e.key === 'Escape') import('./law.js').then(l => l.shut()); return }
  const zy = (e.ctrlKey || e.metaKey) && !e.altKey ? e.key.toLowerCase() : ''; if (zy === 'z' || zy === 'y') { e.preventDefault(); const again = zy === 'y' || e.shiftKey; if (S.draw) again ? draw.redo() : draw.undo(); else if (S.edit && !again) { back(); paint() } return }
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === '?') { e.preventDefault(); return help() }
  if (S.draw && draw.key(e)) return; if (!S.set.keys && /^[a-z0-9\[\]]$/i.test(e.key)) return
  const k = e.key, i = YEARS.indexOf(S.year), step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -2, ArrowUp: 2 }[k]
  if (step && !S.draw && e.target.id !== 'date') { e.preventDefault(); year(YEARS[Math.max(0, Math.min(YEARS.length - 1, i + step))]) }
  else if (k === 'Escape') { if (menuOpen()) shut(); else if (H.classList.contains('pin')) hover(null, 'force'); else if (!$('note').hidden) note(null); else if (S.edit) { S.edit = null; paint() } else if (S.st) go(null) }
  else if (menuOpen() === $('bMargins') && (k === '1' || k === '2')) k === '1' ? preset(15, 5, 1) : preset(5, 3, 1)
  else if (S.edit && '012'.includes(k)) { const p = { 0: null, 1: 'D', 2: 'R' }[k]; S.pick = S.pick === p ? null : p; paint() }
  else if ({ m: 1, s: 1, c: 1, t: 1 }[k]) { const b = $({ m: 'bMargins', s: 'bSource', c: 'bCompare', t: 'bLevel' }[k]); if (k === 't') S.draw || go(S.st ? null : 'VA'); else menuOpen() === b ? shut() : b.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })) }
  else if (k === 'd') S.draw ? 0 : startDraw(); else if (k === 'l' && S.st) sm.topo(); else if (k === 'b' && S.st) backdrop(S.set.streets ? 'relief' : 'streets'); else if (k === 'p' && S.st) shadePrecincts(); else if (k === 'n' && S.st) numbers(); else if (k === '3' && S.st && !S.draw) sm.solid(!sm.is3d()); else if (k === 'Enter' && S.edit && e.target.tagName !== 'BUTTON') { S.edit = null; paint() }
})
addEventListener('keyup', e => { keys.shift = e.shiftKey; keys.alt = e.altKey })

// ---- saved drawings, files and links ----
async function library() {
  let list; try { list = await maps.all() } catch { return dialog('<h2>My Drawings</h2><p>This browser isn\u2019t letting WarPig save maps. A private window does that. Export a file to keep your work.</p><div class="row"><button data-x>OK</button></div>') }
  list = list.filter(m => !m.ch); const when = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  const d = dialog(`<h2>My Drawings</h2>${list.length ? `<div class="scroll"><table class="maps"><tr><th>Name<th>Updated<th>State<th>Type<th></tr>${list.map(m => `<tr><td><button data-o="${m.id}">${esc(m.name)}</button><td>${when(m.updated)}<td>${m.st}<td>${{ congress: 'Congress', upper: 'Senate', lower: 'House', other: 'Other' }[m.level]}<td><button class="del" data-del="${m.id}" aria-label="Delete ${esc(m.name)}">\u2715</button></tr>`).join('')}</table></div>` : '<p>Nothing here yet. Every map you draw is saved by itself.</p>'}<p class="dim">Your maps live on this computer, in this browser. A backup keeps them safe if it\u2019s lost or cleared. Challenge maps are kept with the challenges, and go in the backup too.</p><div class="row"><button class="go1" id="nw">New Drawing</button><button id="bk">Backups\u2026</button><button data-x>Close</button></div>`)
  d.querySelector('#nw').onclick = () => { d.close(); startDraw({ ask: true }) }; d.querySelector('#bk').onclick = () => { d.close(); prefs('backup') }
  d.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => { d.close(); const m = list.find(x => x.id === b.dataset.o); if (S.st !== m.st) await go(m.st); startDraw({ map: m, kept: true }) })
  d.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (b.textContent !== 'Delete?') { b.textContent = 'Delete?'; return } await maps.del(b.dataset.del); library() })
}
const backup = async () => (await import('./backup.js')).toFile()
export async function openFile(f) {
  try {
    const text = await f.text(); let j = null; if (/^\s*[{[]/.test(text)) j = JSON.parse(text)
    if (j?.app === 'warpig') {   // newer copies already here always win
      const have = new Map((await maps.all()).map(m => [m.id, m.updated])); let n = 0; const all = await maps.all(), old = new Map(all.map(m => [m.id, m])); for (const q of j.maps ?? []) { const m = tidy(q), o = m && old.get(m.id); if (!m || (m.medal && o ? o.medal > m.medal || o.medal === m.medal && (o.rank ?? -1e99) >= (m.rank ?? -1e99) : have.get(m.id) >= m.updated)) continue; await maps.put(m); if (!m.ch) n++ }
      const had = Object.keys(play.c).length; joinPlay(j.play)
      const g = v => Number.isFinite(+v) ? Math.max(0, +v) : null, known = Object.fromEntries(Object.entries(j.set ?? {}).filter(([k, v]) => k in S.set && k !== 'hub' && typeof v === typeof S.set[k])); Object.assign(S.set, known); for (const k in S.margins) S.margins[k] = g(j.margins?.[k]) ?? S.margins[k]
      for (const d of j.dates ?? []) if (/^\d{4}-\d\d-\d\d$/.test(d?.d) && d.n && !S.dates.some(x => x.d === d.d && x.n === d.n)) S.dates.push({ n: String(d.n).slice(0, 40), d: d.d }); if (!Object.keys(S.edits).length) S.edits = tidyEdits(j.edits)
      keep(); dress(); await paint(); await library(); const more = Object.keys(play.c).length - had; return say(`${n === 1 ? 'Added 1 map' : `Added ${n} maps`}${j.play ? more > 0 ? ` and ${more} ${more === 1 ? 'medal' : 'medals'}` : ', and your medals are up to date' : ''}`)
    }
    const m = await (await drawPart()).read(text, j, f.name); if (S.st !== m.st) await go(m.st); await startDraw({ map: m, keep: true }); if (m.message) dialog(`<h2>Opened ${esc(f.name)}</h2><p>${esc(m.message)}</p><div class="row"><button data-x>OK</button></div>`)
  } catch (e) { dialog(`<h2>That file didn\u2019t open</h2><p>${esc(e.message)}</p><p class="dim">WarPig opens Precinct Assignment and District Shapes files from Dave\u2019s, Districtr files, and its own backups.</p><div class="row"><button data-x>OK</button></div>`) }
}
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f) }
addEventListener('dragover', e => { e.preventDefault(); $('drop').hidden = false }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').hidden = true }); addEventListener('drop', e => { e.preventDefault(); $('drop').hidden = true; const f = e.dataTransfer.files[0]; if (f) openFile(f) })

// ---- countdown: elections, and dates only this computer knows ----
const EVENTS = () => { const y = new Date().getFullYear(), next = [0, 1, 2, 3, 4].map(i => y + i).map(a => ({ n: `${a} ${a % 4 === 0 ? 'President and Congress' : a % 2 === 0 ? 'Congress' : a % 4 === 1 ? 'Virginia governor' : 'Virginia legislature'}`, t: +dayOf(a) })).filter(e => e.t > Date.now() - 864e5).slice(0, 3); return [...S.dates.map(d => ({ n: d.n, t: +new Date(d.d + 'T00:00') })), ...next] }
function tick() { const l = EVENTS().sort((a, b) => a.t - b.t), e = l.find(x => x.n === S.set.event) ?? l.find(x => x.t > Date.now()); if (!e) return; const s = Math.round((e.t - Date.now()) / 1000), a = Math.abs(s), p = n => String(n).padStart(2, '0'), d = Math.floor(a / 86400); $('bCount').innerHTML = `${s > 0 ? '\u2212' : '+'}<b>${d}</b>${d === 1 ? 'day' : 'days'}${innerWidth > 1525 ? `<b>${p(Math.floor(a / 3600) % 24)}</b>hrs<b>${p(Math.floor(a / 60) % 60)}</b>mins<b>${p(a % 60)}</b>s` : ''}`; const w = `Countdown: ${d} ${d === 1 ? 'day' : 'days'} ${s > 0 ? 'until' : 'since'} ${e.n}`; if ($('bCount').getAttribute('aria-label') !== w) { $('bCount').title = e.n; $('bCount').setAttribute('aria-label', w) } }
setInterval(tick, 1000)
menuButton($('bCount'), () => [...EVENTS().sort((a, b) => a.t - b.t).map(e => ({ t: e.n, s: new Date(e.t).toLocaleDateString(), on: S.set.event === e.n, go: () => { S.set.event = e.n; keep(); tick() } })), { t: 'Add Your Own Date\u2026', cut: true, go: dates }])
export function dates() {
  const d = dialog(`<h2>Your countdown dates</h2><p class="dim">These stay on this computer. They\u2019re never in a shared link, picture or report.</p>${S.dates.map((x, i) => `<p>${esc(x.n)}, ${esc(x.d)} <button data-i="${i}">Remove</button></p>`).join('')}<label>Name<input id="n" maxlength="40"></label><label>Date<input id="w" type="date"></label><div class="row"><button class="go1" id="ad">Add</button><button data-x>Done</button></div>`)
  d.querySelector('#ad').onclick = () => { const n = d.querySelector('#n').value.trim(), w = d.querySelector('#w').value; if (n && w) { S.dates.push({ n, d: w }); S.set.event = n; keep(); tick(); dates() } }; d.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { S.dates.splice(+b.dataset.i, 1); keep(); dates() })
}

// ---- about, installing, working offline ----
let install = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e })
function about() {
  const d = dialog(`<h2>WarPig</h2><p>Elections on real terrain, and district drawing for all 50 states. Everything runs on this computer: no account, no ads, no tracking.</p><p class="dim">Version ${VERSION}, ${RELEASED}</p><div class="row"><button class="go1" id="ins" ${install ? '' : 'hidden'}>Install as an App</button><button id="nw">What\u2019s New</button><button id="ks">Shortcuts</button><button id="off">Offline States</button><button id="cd">Countdown Dates</button><button id="rp">Report a Problem</button><button id="cr">Credits</button></div><p class="dim">Inspired by <a href="https://map.jacksonjude.com" target="_blank" rel="noopener">JacksonJude\u2019s Election Map</a> and <a href="https://davesredistricting.org" target="_blank" rel="noopener">Dave\u2019s Redistricting</a>. Not affiliated with either.</p><div class="row"><button data-x>Close</button></div>`)
  const q = (k, f) => { d.querySelector(k).onclick = () => { d.close(); f() } }; q('#nw', async () => (await import('./help.js')).news()); q('#ks', help); q('#off', () => prefs('offline')); q('#rp', async () => (await import('./help.js')).report()); q('#cr', credits); d.querySelector('#ins').onclick = () => { install?.prompt(); install = null }; d.querySelector('#cd').onclick = dates
}
export function credits() {
  dialog(`<h2>Credits and sources</h2><p>Precincts, people and votes: Dave\u2019s Redistricting (<a href="https://github.com/dra2020/vtd_data" target="_blank" rel="noopener">vtd_data</a>, CC BY-SA 4.0), with data from VEST, Redistricting Data Hub, Steve Gerontakis with John Mifflin (2008), and Ryne Rohla/Decision Desk HQ (2012). The prepared state files here carry the same license and are never for sale. Votes from 2022 on: this data was obtained from the <a href="https://redistrictingdatahub.org" target="_blank" rel="noopener">Redistricting Data Hub</a>, and its own terms apply. Scoring formulas: dra-analytics (MIT).</p><p>House results through 2024: MIT Election Data and Science Lab, with a few slips corrected. 2026: <a href="https://earlyreturns.vikramrai.com" target="_blank" rel="noopener">Early Returns</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>), from Wikipedia\u2019s state pages and state election offices, as of December 23, 2026, checked against the states\u2019 own counts. Past district lines: Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis, UCLA. Census blocks, population, today\u2019s district lines and state shapes: US Census Bureau. Streets and buildings: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors (ODbL), served by <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> in the <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> format. Terrain: <a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">Mapterhorn</a>, US Geological Survey. Map engine: MapLibre (BSD-3). Type: Cabin, Roboto, and a trimmed Bree Serif renamed WarPig Head (OFL). Place marks: Maki by Mapbox (public domain). Icons: Lucide (ISC).</p><div class="row"><button data-x>Close</button></div>`)
}
if ('serviceWorker' in navigator && !location.search.includes('nosw')) navigator.serviceWorker.register('sw.js').then(r => {
  const first = !navigator.serviceWorker.controller, ready = w => { if (first || !navigator.serviceWorker.controller) return; const b = $('fresh'); b.hidden = false; b.onclick = () => { b.hidden = true; w.postMessage('go') } }
  if (r.waiting) ready(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w) }) })
  let done = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (first || done) return; done = true; location.reload() })
  navigator.serviceWorker.ready.then(q => setTimeout(() => q.active?.postMessage('fill'), 4000)); setInterval(() => r.update().catch(() => 0), 36e5 * 6)
}).catch(() => 0)
navigator.storage?.persist?.().catch(() => 0)

// ---- the first time it opens, and a link that carries a private note ----
const pack = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), unpack = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))
const fly = async () => { if (S.draw) await leaveDraw(); if (S.st !== 'VA') await go('VA'); sm.fly(say) }
function welcome(note, trial) {
  if (!trial) { S.set.met = 1; keep() } const d = dialog(`${note ? `<p class="letter">${esc(note)}</p>` : ''}<h2>WarPig</h2><p>Every US House election since 1976, on real terrain. Open a state, tilt its mountains, and draw its districts.</p><div class="row"><button class="go1" data-w="fly">Fly Over Virginia</button><button data-w="draw">Draw Virginia</button><button data-x>Look Around</button></div>`)
  d.querySelectorAll('[data-w]').forEach(b => { b.onclick = async () => { d.close(); if (b.dataset.w === 'fly') return fly(); if (S.st !== 'VA') await go('VA'); startDraw() } })
}
async function compose(was = { n: '', s: [] }) {   // reached only by adding #note to the address
  const { WHEN } = await import('./badges.js'), l = was.s, row = (s, i) => { const [k, day] = s.w.split(':'); return `<fieldset data-i="${i}"><label>Name<input data-f="t" maxlength="60" value="${esc(s.t)}" placeholder="The Grand Slam"></label><label>What it says when it appears<textarea data-f="m" rows="2" maxlength="400">${esc(s.m)}</textarea></label><label>What sets it off<select data-f="w">${WHEN.map(([v, t]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select></label>${k === 'date' ? `<label>Date<input data-f="day" type="date" value="${esc(day ?? '')}"></label>` : ''}<button data-cut="${i}">Remove</button></fieldset>` }
  const d = dialog(`<h2>A note for whoever opens it</h2><p class="dim">Your words travel inside the link. They aren\u2019t uploaded or saved anywhere, and only someone with the link can see them.</p><label>Note<textarea id="v" rows="5" maxlength="1500">${esc(was.n)}</textarea></label><h3>Secret achievements</h3><p class="dim">Write as many as 12. Nothing in WarPig mentions them until one goes off, and then your words appear.</p>${l.map(row).join('')}<div class="row"><button id="add" ${l.length >= 12 ? 'disabled' : ''}>Add a Secret Achievement</button></div><div class="row"><button class="go1" id="k">Copy the Link</button><button id="see">See the Note First</button><button data-x>Cancel</button></div>`)
  const read = () => ({ n: d.querySelector('#v').value.trim(), s: [...d.querySelectorAll('fieldset')].map(f => { const g = k => f.querySelector(`[data-f=${k}]`)?.value.trim() ?? '', w = g('w'); return { t: g('t'), m: g('m'), w: w === 'date' ? `date:${g('day')}` : w } }) }), again = f => { const x = read(), top = d.scrollTop; f(x); compose(x).then(() => { d.scrollTop = top }) }
  d.querySelector('#add').onclick = () => again(x => x.s.push({ t: '', m: '', w: 'medal1' })); d.querySelectorAll('[data-cut]').forEach(b => { b.onclick = () => again(x => x.s.splice(+b.dataset.cut, 1)) }); d.querySelectorAll('[data-f=w]').forEach(b => { b.onchange = () => again(() => 0) })
  d.querySelector('#see').onclick = () => { const x = read(); if (x.n) welcome(x.n, true) }
  d.querySelector('#k').onclick = () => { const x = read(), bad = x.s.findIndex(s => !s.t || s.w === 'date:'); if (bad >= 0) { const f = d.querySelectorAll('fieldset')[bad]; (f.querySelector('[data-f=t]').value.trim() ? f.querySelector('[data-f=day]') : f.querySelector('[data-f=t]')).focus(); return say('Each secret achievement needs a name, and a date if you chose one') } if (!x.n && !x.s.length) return; copy(`${location.origin}${location.pathname}#hi=${pack(x.s.length ? JSON.stringify(x) : x.n)}`, `Send it to the person you wrote to, or open it once on their computer.${x.s.length ? ' Opening it yourself puts the secrets in your own browser, so test it in an Incognito window.' : ''}`) }
}
function letter(t) {   // a plain note, or a note with secret achievements tucked in
  let x = null; try { x = JSON.parse(t) } catch { /* only words */ } if (!Array.isArray(x?.s)) return welcome(t.slice(0, 1500)); for (const s of x.s.slice(0, 12)) hide(s); joinPlay({}); welcome(String(x.n ?? '').slice(0, 1500))
}

// ---- begin ----
export async function openHash() {
  const h = location.hash.slice(1)
  if (h.startsWith('m=')) { const m = await (await drawPart()).fromLink(h.slice(2)); await go(m.st); await startDraw({ map: m, keep: true }); return true }
  if (h.startsWith('d=')) { const m = (await maps.all()).find(x => x.id === h.slice(2)); if (!m) return; await go(m.st); await startDraw({ map: m, kept: true }); return true }
  if (h.startsWith('r=')) {
    const [y, d] = h.slice(2).split('.'), e = tidyEdits(JSON.parse(atob(d.replace(/-/g, '+').replace(/_/g, '/')))), mine = Object.keys(S.edits).length; history.replaceState(history.state, '', home())
    const take = () => { if (YEARS.includes(+y)) S.year = +y; S.edits = e; S.undo = []; S.src = 'mine'; S.cmp = null; paint() }
    if (!mine || JSON.stringify(S.edits) === JSON.stringify(e)) take(); else { const q = dialog(`<h2>Open this results map?</h2><p>It replaces your own, which has ${mine} changed ${mine === 1 ? 'seat' : 'seats'}.</p><div class="row"><button class="go1" id="k">Open</button><button data-x>Keep Mine</button></div>`); q.querySelector('#k').onclick = () => { q.close(); take() } }
  }
  if (h === 'note' || h.startsWith('hi=')) { history.replaceState(history.state, '', home()); h === 'note' ? compose() : letter(unpack(h.slice(3))); return }
  const m = /^([A-Z]{2})(?:-(\d{4}))?(?:-vs-(\d{4}))?(-districts)?(?:@([-\d.,]+))?$/.exec(h); if (!m || m[1] !== 'US' && !STATES[m[1]]) return
  if (YEARS.includes(+m[2])) { S.year = +m[2]; S.cmp = YEARS.includes(+m[3]) && +m[3] < S.year ? +m[3] : null; S.src = 'past'; S.edit = null } if (m[4]) S.set.national = 'districts'
  if (S.draw) await leaveDraw(); await go(m[1] === 'US' ? null : m[1]); if (m[5] && S.st) sm.goTo(m[5]); return true
}
// What shows first, when no link says otherwise
async function opening() {
  const o = S.set.open; if (location.search.includes('test')) return false; if (o === 'last' && S.drew) return resume().catch(() => false); if (o === 'va' || o === 'new') { await go('VA'); if (o === 'new') startDraw(); return true } return false
}
async function begin() {
  dress(); await ready; await us.setup({ hover, tap: (a, e) => { if (S.edit && a[1] !== null) return edit(a, e); if (e.pointerType === 'mouse' || S.set.national === 'totals' && e.pointerType === '') go(a[0]); else hover(a, e, true) } })
  const link = () => openHash().catch(e => { if (e instanceof Told) return true; dialog(`<h2>That link didn\u2019t open</h2><p>${esc(e.message)}</p><div class="row"><button data-x>OK</button></div>`) })
  tick(); const plain = !location.hash, met = S.set.met; if (!await link() && !(plain && await opening())) await paint(); addEventListener('hashchange', link)
  document.body.dataset.ready = 1; setTimeout(() => $('boot')?.remove(), 400); if (location.search.includes('test')) S.seen = VERSION; else if (plain && !met) { S.seen = VERSION; welcome() } else if (S.seen !== VERSION) import('./help.js').then(h => h.news(S.seen)); setTimeout(() => import('./backup.js').then(b => b.begin()).catch(() => 0), 3000)
  if (play.secret.length || play.days.length) setTimeout(async () => (await import('./badges.js')).check({ type: 'open' }), 2500)
  addEventListener('flown', async () => (await import('./badges.js')).check({ type: 'fly' })); addEventListener('peak', async () => (await import('./badges.js')).check({ type: 'peak' }))
  setTimeout(() => { import('./statemap.js').catch(() => 0) }, 1500)   // warm up, so the first state opens at once
  if ('launchQueue' in window) launchQueue.setConsumer(async p => { if (p.files?.length) openFile(await p.files[0].getFile()) })
}
begin()   // not awaited here, because the drawing part loads this file too
if (location.search.includes('test')) window.wp = { S, go, races, seats, year, startDraw, get sm() { return sm }, get draw() { return draw } }

