// The screen itself: top bar, slider, hover box, opening and closing states, editing results.
import { S, STATES, EVERY, MORE, sides, LAST, SHADE, VERSION, RELEASED, keep, load, dayOf, dateIn, congress, maps, charts, tidy, play, joinPlay, keepPlay, hide } from './model.js'
import { prepare, whole as allHere, mapOf, OFFICE, ORDER, CYCLE, PLACES, REDREW, now as shown, against, yearsOf, last, nearest, prior, ready, need, got1, wanted, file, races, plain, past, id, seats, top2, main, held, fill, tones, party, label, leadOf, everyone, tally, tipping, swing, shift, put, undo, redo, store, start, show, tidyChart, moved, title, tag, dye, within, evOf, byDistrict, kin, here, together, stateFill } from './results.js'
import { LEG, legs, known, shape, from, newest, elections, note as about1, order, chamber, tag as short, district } from './legs.js'
import * as cards from './cards.js'
import * as story from './story.js'
import { $, esc, menuButton, menuOpen, shut, later, dialog, say, save, note, open, again, during, chip } from './ui.js'
import * as side from './side.js'
import * as us from './national.js'
import { put as dress, light, big } from './looks.js'
import { icon } from './icons.js'
addEventListener('unsaved', () => say('This browser couldn\u2019t save that results map, so it lasts only until the page closes. Use Copy, Save as a File'))
addEventListener('blocked', () => chip('WarPig is open in another tab from before an update. Close that tab so your maps can load.'))
let sm, draw, extra                                              // big parts load only when they're needed
// The last few errors, kept for a problem report. They stay on this computer
const slip = t => { try { const l = JSON.parse(localStorage.warpigLog || '[]'); l.push(`${new Date().toLocaleString()}: ${String(t).slice(0, 300)}`); localStorage.warpigLog = JSON.stringify(l.slice(-12)) } catch { /* private window */ } }
addEventListener('error', e => slip(`${e.message} (${(e.filename ?? '').split('/').pop()}:${e.lineno})`)); addEventListener('unhandledrejection', e => { if (!(e.reason instanceof Told)) slip(e.reason?.stack?.split('\n').slice(0, 3).join(' ') ?? e.reason) })
const mapPart = async () => { const m = await import('./statemap.js'); await m.setup(); return sm = m }   // sm: only once it's ready for anything
export const drawPart = async () => { draw ??= await import('./draw.js'); return draw }, drawing = () => draw
addEventListener('renamed', () => paint())
const extras = async () => { extra ??= await import('./extras.js'); return extra }
const game = () => import('./play.js')
let lean, wired; const leaning = () => lean?.showing()   // precinct shading while exploring

// ---- the hover box ----
const H = $('hover'), keys = { shift: false, alt: false }; let now = null, size = null, spot1 = null   // size: the card's, measured once for each card. spot1: where it was last put
export function hover(a, e, pin) {
  if (cards.typing()) { if (!a && e === 'force') cards.settle(); else if (!pin) return; else cards.settle() }
  if (H.classList.contains('pin') && !pin && a) return
  if (a && !S.st) intend(a[0], pin ? 0 : 130); else if (!a) clearTimeout(intent)
  if (!a) { if (!pin && H.classList.contains('pin') && e !== 'force') return; H.hidden = true; H.className = ''; now = null; return }
  const key = a.join(), look = pin ? 'pin' : ''; if (now !== key || pin) {
    const t = cards.card(a, county && S.st && a[0] === S.st && a[2] ? county.races[a[1]] : null), tips = [t.includes('class="votes"') && 'Shift to show votes', !S.st && 'Click to expand'].filter(Boolean).join('<br>')   // a card without vote counts has nothing for Shift to show
    H.innerHTML = t + (pin ? `<div class="go">${S.st ? '' : '<button data-go class="go1">Open</button>'}<button data-no aria-label="Close">\u2715</button></div>` : tips && `<em>${tips}</em>`); now = H.dataset.a = key; size = null
  }
  if (H.hidden || H.className !== look) { H.hidden = false; H.className = look; size = null } place(e, pin)
}
function place(e, pin) {   // it slides over on a layer of its own, so nothing under it is laid out or painted again
  const [w, h] = size ??= [H.offsetWidth, H.offsetHeight], x = Math.max(4, Math.min(e.clientX + (pin ? -w / 2 : 10), innerWidth - w - 6)), y = Math.max(4, pin ? Math.min(e.clientY - h - 24 < 60 ? e.clientY + 24 : e.clientY - h - 24, innerHeight - h - 6) : Math.min(e.clientY + 10, innerHeight - h - 6)); spot1 = e
  H.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
}
// Shift, the moment it goes down or comes up. The pointer knows about it too, even when the keyboard is busy elsewhere
function shifted(e) {
  keys.alt = !!e.altKey; const on = !!e.shiftKey; if (on === keys.shift) return; keys.shift = on; H.toggleAttribute('data-votes', on)
  if (!H.hidden && H.className !== 'list' && now && spot1) { size = null; place(spot1, H.className === 'pin') }   // the longer numbers can make a card wider
}
addEventListener('blur', () => shifted({}))
// What's in a slice of the ring, while the mouse is on it
export function choose(html, e) { if (H.classList.contains('pin') || !html && !H.dataset.k) return; H.dataset.k = html ? 1 : ''; if (!html) { H.hidden = true; now = null; return } if (now !== html || H.hidden || H.className !== 'list') { H.innerHTML = html; now = html; size = null; H.hidden = false; H.className = 'list' } place(e) }
H.addEventListener('click', e => { const s = e.target.closest('[data-seat]'); if (s && !cards.typing()) { const st = H.dataset.a.split(',')[0], b = H.getBoundingClientRect(); return hover([st, +s.dataset.seat], { clientX: b.x + b.width / 2, clientY: b.bottom + 24 }, true) } if (e.target.closest('[data-go]')) { const st = H.dataset.a.split(',')[0]; hover(null, 'force'); go(st) } else if (e.target.closest('[data-no]')) { hover(null, 'force'); us.mark() } })

// ---- draw what's on screen ----
let turn = 0, good = [S.k, S.year, S.cmp]
// The date of an election, or just its year when states voted on days of their own
export const dateText = (k = shown().k, y = shown().y) => { const day = Object.values(file(k, y) ?? {}).flat?.().map?.(r => /d\|([\d-]+)/.exec(r?.[3] ?? '')?.[1]).filter(Boolean); if (y % 2 && k === 'S') return day?.length === 1 ? dateIn(new Date(day[0] + 'T12:00')) : String(y); return k === 'H' && y < 1880 ? `${y}\u2013${String((y + 1) % 100).padStart(2, '0')}` : y < 1848 ? String(y) : dateIn(dayOf(y)) }
export async function paint() {
  const me = ++turn; if (!allHere()) { try { await during(prepare()) } catch { if (me === turn) { [S.k, S.year, S.cmp] = good; say('That election needs the internet the first time') } else return } if (me !== turn) return } good = [S.k, S.year, S.cmp]
  const { k, y, chart } = shown(), b = against(); $('bYear').textContent = `\u2019${String(y).slice(2)}`; $('bLevel').textContent = S.st ?? 'US'; $('bLevel').setAttribute('aria-label', `State: ${STATES[S.st] ?? 'United States'}`); $('bYear').setAttribute('aria-label', S.draw ? 'Votes for this map' : `Election: ${y}`); $('bKind').textContent = S.draw ? '' : { U: 'SS', L: 'SH' }[k] ?? k; $('bKind').hidden = !!S.draw; $('bKind').setAttribute('aria-label', `Office: ${OFFICE[k]}`); address()
  $('bSource').textContent = S.draw ? `Drawing: ${S.draw.name}` : b ? 'Comparing' : chart ? chart.name : 'Past Elections'; $('bSource').setAttribute('aria-label', `Map source: ${$('bSource').textContent}`); slider()
  const words = (b, t) => { $(b).querySelector('.w').textContent = t; $(b).setAttribute('aria-label', t) }
  words('bCopy', S.draw ? 'Save' : S.edit ? 'Save' : chart ? 'Edit' : 'Copy'); words('bMargins', S.edit || S.draw ? 'Shift' : 'Margins'); words('bSettings', 'Settings'); words('bCompare', 'Compare')
  $('bName').hidden = !S.draw && !(chart && !b); $('kept').hidden = !S.draw; if (S.draw) return draw?.refresh()
  side.results(); info(); S.st ? await stateLines() : await us.paint(); keep(); if (!story.told() || k === 'H') story.ensure().then(() => { if (me === turn && !S.draw) info() }); if (!S.st) remember()
}
// ---- the home screen, kept as he leaves it ----
// index.html shows it at once on his next visit, and WarPig takes its place as soon as it's running
let pose = 0; const HOME = 'warpigHome', SHOWS = 'national seats flips pie ballot ev heldMap heldLeg heldPie cycle specials date relief theme text look two open'.split(' '), same = () => JSON.stringify([S.k, S.year, S.src, S.margins, S.tones, S.dates, ...SHOWS.map(k => S.set[k])]),   // the settings that show on it
  blob64 = b => new Promise(r => { const f = new FileReader; f.onload = () => r(f.result); f.readAsDataURL(b) })
const remember = () => { clearTimeout(pose); pose = setTimeout(() => idly(async () => {
  if (S.st || S.draw || $('was')) return; try {
    if (S.edit || S.cmp || S.src !== 'past' || S.set.open !== 'us' || S.set.national !== 'totals') return localStorage.removeItem(HOME)
    const s = same(), art = await us.portrait(), pic = art ? `<img id="usArt" alt="" src="${await blob64(art)}">` : ''; if (S.st || S.draw || S.edit || S.cmp || s !== same()) return
    const m = $('us').cloneNode(true); m.querySelector('#gH').removeAttribute('d'); m.querySelector('#gD').replaceChildren(); for (const e of [$('date'), $('date2')]) e.setAttribute('value', e.value)
    localStorage[HOME] = JSON.stringify({ v: VERSION, w: innerWidth, h: innerHeight, n: SHOWS, s, c: art ? 'painted' : '', t: `${$('top').outerHTML}<main><section id="stage">${pic}${m.outerHTML.replace(/ d="[^"]*"/g, d => d.replace(/(\.\d)\d+/g, '$1'))}</section>${$('slide').outerHTML}${$('side').outerHTML}</main>` })
  } catch { /* no room for it, or a private window */ }
}), 1200) }
addEventListener('resize', () => { if (!S.st) remember() })
// The real one is ready underneath
async function takeOver() { const w = $('was'); if (!w) return; const off = () => { w.remove(); remember() }; for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, off, { once: true, capture: true }); await Promise.race([Promise.all([story.ensure(), us.dressed()]), new Promise(r => setTimeout(r, 2500))]); requestAnimationFrame(off) }
const ABOUT = { DC: 'Washington elects a delegate, who can\u2019t vote on final passage in the House. It has had three electoral votes since 1964.', PR: 'Puerto Rico elects a resident commissioner, who can\u2019t vote on final passage in the House. It has no vote for president.' }
let atlas = null; const FOR = { P: 'president', S: 'the Senate', G: 'governor', H: 'the House', U: 'the state senates', L: 'the state houses' }
// A legislature's own lines in the panel: who has how many seats, the elections before and after, and anything odd about the map
const chamber1 = (st, k, y, t) => !elections(st, k).length ? `${cards.none(st, k)}.` : `${chamber(st, k)}, ${y}: ${t.map(([p, n]) => `${n} ${party(p)}`).join(', ') || 'nobody on record'}. ${cards.upText(st, k, y)}.`
function chamber2(st, k, y) {
  const e = elections(st, k), a = e.findLast(x => x < y), z = e.find(x => x > y), over = floating(st, k, y), lines = from(st, k, y); let h = (a || z) && !shown().chart ? `<div class="near">${a ? `<button data-when="${a}">\u2039 ${a} election</button>` : ''}${z ? `<button data-when="${z}">${z} election \u203A</button>` : ''}</div>` : ''
  if (about1(st, k, y)) h += `<p class="dim">${esc(about1(st, k, y))}</p>`; if (e.length && lines <= 0) h += `<p class="dim">WarPig has no file of the lines used in ${y}, so the seats aren\u2019t drawn. The ring has all of them.</p>`
  if (st === 'NE' && k === 'U') h += `<p class="dim">Nebraska\u2019s one chamber is officially nonpartisan. ${y < 2020 ? 'These sources don\u2019t say which party its members belonged to before 2020.' : 'The colors show the party each member belongs to.'}</p>`
  if (over.length) h += `<button id="over">Districts that lie over others<small>${over.length}</small></button>`; return h
}
let shapes = null   // which lines are on the map now, and the districts in them
// New Hampshire's House has districts that lie over others, so the map can't show them
const floating = (st, k, y) => st === 'NH' && k === 'L' && shapes?.key === `${st}${k}${from(st, k, y)}` ? races(st).filter(r => !shapes.has(shape(r.d))) : []
// Who leads more chambers, across the country
function chambers() { const o = {}; for (const st in STATES) { const [a, b] = top2(seats(st, true)); if (a) { const p = b && a[1] === b[1] ? 'T' : a[0]; o[p] = (o[p] ?? 0) + 1 } } return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([p, n]) => p === 'T' ? `${n} tied` : `${party(p, 1)} ${n}`).join(', ') }
function info() {
  const box = $('info'), { k, y, chart } = shown(), b = against(); let h = '', tail = ''
  if (S.st) {
    const st = S.st, l = races(st), c = seats(st, LEG(k) && !b), t = top2(c), whole = l.filter(r => !r.d && l.length > 1 && k === 'H'), r = byDistrict(k) ? null : l.find(x => x.d === (S.race ?? 0)) ?? l[0]
    h = `<div class="who"><div><h2>${STATES[st]}</h2><div class="dim">${MORE[st] && !l.length ? LEG(k) ? cards.none(st, k) + '.' : ABOUT[st] : b ? `${esc(title(b))} to ${esc(title(shown()))}${r?.diff && r.w ? `. ${leadOf(r.w, r.m)} shift` : ''}${county?.won ? `. Counties moved: ${county.won}` : ''}` : LEG(k) ? esc(chamber1(st, k, y, t)) : k === 'H' ? t.map(([p, n]) => `${n} ${party(p)}`).join(', ') || (l.length ? 'No leader' : `No House seats in ${y}`) : r ? `${OFFICE[k]}, ${y}${r.sp ? ', special election' : ''}. ${r.w ? esc(leadOf(r.w, r.m ?? 0)).replace(' +0.0', '') : 'Tossup'}${county?.won ? `. Counties: ${county.won}` : ''}` : `${OFFICE[k]}: no race in ${y}`}</div></div><button class="go1" id="toDraw">Draw districts</button></div>`
    if (county?.gap) h += `<p class="dim">${county.gap}</p>`; if (LEG(k) && !MORE[st]) h += b ? !b.chart && b.k === k && from(st, k, y) !== from(st, k, b.y) ? '<p class="dim">The lines changed between these two elections, so the same number can be a different place.</p>' : '' : chamber2(st, k, y); if (l.length > 1 && !byDistrict(k)) h += `<div class="seg" role="radiogroup" aria-label="Race">${l.map(x => `<button role="radio" aria-checked="${x.d === (r?.d ?? 0)}" data-race="${x.d}">${k === 'P' ? x.d ? id(st, x.d, 'P') : 'Statewide' : x.sp ? 'Special' : 'Regular'}</button>`).join('')}</div>`
    if (whole.length) h += whole.map(x => `<button data-whole="${x.d}" class="whole"><i style="background:${fill(x)}"></i>${x.n > 1 ? `${x.n} seats` : '1 seat'} for the whole state</button>`).join('')
    h += !byDistrict(k) && !county && l.length ? '<p class="dim">No county returns for this one.</p>' : ''; tail = (mapOf(st) && !b ? `<div class="mine"><p>These are the districts of your map “${esc(mapOf(st).name)}.”</p><button data-own="${mapOf(st).id}">Open This Drawing</button></div>` : '') + (S.drew?.st === st && S.drew.id !== mapOf(st)?.id ? resumeRow() : '')
  } else h = S.edit ? `<b>Editing results.</b> ${byDistrict(k) ? 'Open a state, or show districts, then ' : ''}${S.edit === 'margin' ? `${byDistrict(k) ? 'click a seat' : 'Click a state'} to give it to the selected party.` : `${byDistrict(k) ? 'click a seat' : 'Click a state'} to type each candidate\u2019s share.`} Ctrl + Z undoes.` : (chart?.m ? atlas ? atlas.row(chart) : (import('./atlas.js').then(m => { atlas = m; info() }), '') : chart ? `<div class="dim">Starts from the real ${chart.y} results for ${FOR[k]}.</div>` : LEG(k) && !b ? `<div class="dim">Chambers led by each party in ${y}: ${esc(chambers())}.</div>` : '') + (S.drew ? resumeRow() : '')
  if (!S.edit && !b) h += story.chart(S.st) + (chart ? '' : story.specialsRow(S.st)); h += tail; if (k === 'H' && !chart && y < 1840 && !S.edit) h += '<p class="dim">For many races before 1840, only shares of the vote are on record.</p>'; box.innerHTML = h
  const q = $('resume'); if (q) { q.onclick = resume; q.onpointerenter = q.onpointerdown = () => maps.one(S.drew?.id).then(m => m && readyFor(m.st, m)).catch(() => 0) } const w = box.querySelector('[data-own]'); if (w) w.onclick = async () => startDraw({ map: await maps.one(w.dataset.own), kept: true }); const a = box.querySelector('[data-atlas]'); if (a) a.onclick = async () => (await import('./atlas.js')).choose(); if (S.st) $('toDraw').onclick = () => startDraw(); story.wire(box, S.st); story.wireSpecials(S.st)
  for (const e of box.querySelectorAll('[data-when]')) e.onclick = () => year(+e.dataset.when); const over = $('over'); if (over) over.onclick = () => open(over, [{ html: 'Each one covers several smaller districts and adds seats to them, so it can\u2019t be drawn on the same map. The word for one is floterial.', tag: 'p' }, ...floating(S.st, k, y).map(r => ({ t: short(S.st, k, r.d), s: r.diff ? leadOf(r.w, r.m) : r.wins ? `${r.n} seats` : r.only ? r.who : `${r.who} +${r.m.toFixed(1)}`, go: () => { const q = $('over').getBoundingClientRect(); hover([S.st, r.d], { clientX: q.x, clientY: q.y }, true) } }))])
  for (const e of box.querySelectorAll('[data-race]')) e.onclick = () => { S.race = +e.dataset.race; shownLines = S.st; paint() }; for (const e of box.querySelectorAll('[data-whole]')) e.onclick = () => { const r = e.getBoundingClientRect(); S.edit ? edit([S.st, 0], { clientX: r.x, clientY: r.y }) : hover([S.st, 0], { clientX: r.x, clientY: r.y }, true) }
}
const agoText = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 1440 ? `${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? 'hour' : 'hours'} ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }
const resumeRow = () => `<button id="resume">Pick up where you left off<small>${esc(S.drew.n)}, ${STATES[S.drew.st]}, ${agoText(S.drew.t)}</small></button>`
export async function resume() { const m = S.drew && await maps.one(S.drew.id).catch(() => null); if (!m) { S.drew = null; keep(); await paint(); return say('That drawing was deleted') } hover(null, 'force'); await through(m.st); await startDraw({ map: m, kept: true }); return true }
let shownLines = '', county = null   // county: the counties on screen, when the whole state decides a race
async function stateLines(st = S.st, still = () => S.st === st) {
  const { k, y } = shown(); if (LEG(k) && !MORE[st]) return seatLines(st, k, y, still); if (k !== 'H' && !MORE[st]) return countyLines(st, k, y, still); county = null; const now1 = () => still() && shown().k === k && shown().y === y, g = await us.lines(st).catch(() => null), list = races(st); if (!now1()) return   // he may have moved on to another election meanwhile
  const m = await mapPart(), key = `${st}${congress(y)}${mapOf(st)?.t ?? ''}`; if (!still()) return; m.lite(false)
  if (shownLines !== key) {
    const only = list.length === 1, all = await us.whole(st).catch(() => null) ?? (await us.counties(st))?.edge; if (!still() || !all) return
    // one race for the whole state, even if the file on hand has other lines inside it
    const f = only || !g ? [{ type: 'Feature', properties: { d: list[0]?.d ?? 0 }, geometry: g && g.features.length === 1 ? g.features[0].geometry : all }] : g.features.map(f => ({ ...f, id: undefined, properties: { d: f.properties.d } })), geo = { type: 'FeatureCollection', features: f }
    m.set('area', geo); if (!S.st) { await m.breath(); if (!now1()) return } m.land(all); if (!S.st) { await m.breath(); if (!now1()) return } aim(m, all, st, !shownLines.startsWith(st)); const label = () => m.names(MORE[st] ? [] : f.filter(x => x.properties.d >= 0).map(x => ({ t: String(only ? list[0].d || 'AL' : x.properties.d || 'AL'), at: m.spot(x.geometry), size: m.size(x.geometry) }))); shownLines = key
    if (S.st) { m.names([]); requestAnimationFrame(() => setTimeout(() => { if (shownLines === key && !S.draw) label() })) } else m.spots(f.map(x => x.geometry)).then(() => { if (shownLines === key && !S.draw) label() })   // the districts first, then their numbers
  }
  const fl = [], c = {}; for (const r of list) { m.paint(r.d, fill(r)); c[r.d] = 1; if (r.flip && S.set.flips) fl.push(r.d) } if (g && list.length !== 1) for (const f of g.features) if (!c[f.properties.d]) m.paint(f.properties.d, '#3a3b41')
  stripes(m, fl); if (S.st) sharpen()
}
// A legislature's districts. For a year whose lines nobody kept, the state is one shape, in the color of whoever led the chamber
async function seatLines(st, k, y, still) {
  county = null; const now1 = () => still() && shown().k === k && shown().y === y, g = await us.lines(st).catch(() => null); if (!now1()) return; const m = await mapPart(), key = `${st}${k}${g ? from(st, k, y) : 'none'}`; if (!now1()) return; m.lite(false)
  if (shownLines !== key) {
    const all = await us.whole(st).catch(() => null) ?? (await us.counties(st))?.edge; if (!now1() || !all) return; const f = g ? g.features.map(f => ({ ...f, id: undefined, properties: { d: f.properties.d } })) : [{ type: 'Feature', properties: { d: 0 }, geometry: all }]
    m.set('area', { type: 'FeatureCollection', features: f }); if (!S.st) { await m.breath(); if (!now1()) return } m.land(all); if (!S.st) { await m.breath(); if (!now1()) return } aim(m, all, st, !shownLines.startsWith(st)); const label = () => m.names(g ? f.map(x => ({ t: short(st, k, x.properties.d), at: m.spot(x.geometry), size: m.size(x.geometry) })) : []); shownLines = key
    if (S.st) { m.names([]); requestAnimationFrame(() => setTimeout(() => { if (shownLines === key && !S.draw) label() })) } else m.spots(f.map(x => x.geometry)).then(() => { if (shownLines === key && !S.draw) label() })
  }
  const fl = [], on = {}, stay = {}, fresh = shapes?.key !== key; shapes = g && Object.assign(new Set(g.features.map(f => f.properties.d)), { key }); for (const r of races(st)) (on[shape(r.d)] ??= []).push(r); if (S.set.heldLeg && !S.cmp) for (const r of held(st)) stay[shape(r.d)] = r
  if (!g) m.paint(0, stateFill(st)); else for (const d of shapes) { const r = on[d] ? together(on[d]) : stay[d]; m.paint(d, r ? fill(r) : '#3a3b41'); if (r?.flip && S.set.flips) fl.push(d) }
  stripes(m, fl); if (S.st) { sharpen(); if (st === 'NH' && fresh && !turning) info1() }
}
// Frames the state when it opens, and again when its borders move: Virginia reached the Ohio River until 1863
let framed = null; function aim(m, edge, st, first) { const b = [999, 999, -999, -999]; for (const p of edge.coordinates) for (const [x, y] of p[0]) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y } const far = framed && b.some((v, i) => Math.abs(v - framed[i]) > .25); framed = b; if (first) { m.fit(edge, st); m.ground(st) } else if (far) m.fit(edge, st, 600) }
const stripes = (m, l) => { m.map.setFilter('flip', ['in', ['get', 'd'], ['literal', l.length ? l : [-1]]]); m.map.setFilter('flip2', ['in', ['id'], ['literal', l.length ? l : [-1]]]) }
// President, Senate and governor: how each county voted, on the counties of that year. Without county returns, the state in one color
const votesBy = async (k, y) => k === 'S' && y % 2 && y !== 1957 ? null : load(`data/votes/c/${k}${y}.json`).catch(() => null)
const sheet = (all, st, d) => (all?.[st] ?? []).find(x => x.k === d)
const countyRace = (st, k, y, x, f, name, i) => { const v = x?.v[f]; if (!v) return null; const total = v.reduce((a, b) => a + b, 0), c = x.c.map(([n, p], j) => [full(k, y, st, x.k, n, p), n, p, v[j]]).filter(q => q[3]).sort((a, b) => b[3] - a[3]); if (!c.length) return null; const m = c.length > 1 ? Math.max(.001, (c[0][3] - c[1][3]) / total * 100) : null; return { st, d: i, k, y, n: 1, total, c, t: {}, w: c[0][2], m: c.length > 1 && c[0][3] === c[1][3] ? 0 : m, only: m === null ? c[0][2] : null, who: c[0][1], full: c[0][0], name } }
// Two candidates can share a last name (Virginia's Warners in 1996), so the party counts too
const full = (k, y, st, d, n, p) => { const c = past(k, y, st).find(r => r.d === d)?.c.filter(q => q[1] === n) ?? []; return (c.find(q => q[2] === p) ?? c[0])?.[0] ?? n }
async function countyLines(st, k, y, still) {
  const list = races(st), race = list.find(r => r.d === (S.race ?? 0)) ?? list[0], cd = race?.d && k === 'P'; const b = against(), [g, v, o] = await Promise.all([us.counties(st, y), votesBy(k, y), b && b.k !== 'H' ? votesBy(b.k, b.y) : null]); if (!still() || !g) return
  const m = await mapPart(); if (!still()) return; const x = cd ? null : sheet(v, st, race?.d ?? 0), was = o && (sheet(o, st, race?.d ?? 0) ?? sheet(o, st, 0)), n = g.geo.features.length, mine = race?.edited && !race.share || race?.edited, key = `${st}${k}${y}${x && !mine ? 'c' : ''}${cd ? race.d : ''}`, by = x && !mine
  county = by ? { races: g.geo.features.map((f, i) => { const r = countyRace(st, k, y, x, f.properties.d, g.names[f.properties.d] ?? f.properties.d, i); if (!r || !b) return r; const p = was && countyRace(st, b.k, b.y, was, f.properties.d, r.name, i); return p ? { ...moved(r, p), name: r.name } : { ...r, diff: true, m: 0, w: null, was: null } }) } : null
  if (county) { const w = {}; for (const r of county.races) if (r?.w) w[r.w] = (w[r.w] ?? 0) + 1; county.won = Object.entries(w).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${n} ${p === 'D' || p === 'R' ? p : label(p)}`).join(', ')
    const got = county.races.reduce((n, r) => n + (r?.total ?? 0), 0); if (!b && race.total && got < .95 * race.total) county.gap = `County returns on record cover ${Math.floor(got / race.total * 100)}% of this vote.` }
  m.lite(by); if (shownLines !== key) {
    const geo = by ? { type: 'FeatureCollection', features: g.geo.features.map((f, i) => ({ type: 'Feature', properties: { d: i }, geometry: f.geometry })) } : { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { d: 0 }, geometry: g.edge }] }; m.set('area', geo); m.land(g.edge); aim(m, g.edge, st, !shownLines.startsWith(st)); m.names([]); shownLines = key
  }
  if (by) county.races.forEach((r, i) => m.paint(i, r ? fill(r) : '#3a3b41')); else m.paint(0, race ? fill(race) : '#3a3b41'); void n; stripes(m, []); if (!S.st) return; blur(); if (!turning) info1()
}
let turning = false; const info1 = () => { turning = true; try { side.results(); info() } finally { turning = false } }
// Close up, today's districts are drawn exactly, block by block, from the Census Bureau's own list
let exact = ''; const blur = () => { exact = ''; sm?.precise(null) }
async function sharpen() {
  const st = S.st, { k: kind, y } = shown(), own = mapOf(st), leg = LEG(kind); if (!st || S.draw || !byDistrict(kind) || sm.flying() || sm.map.getZoom() < 8) return; const k = leg ? st + kind + from(st, kind, y) : st + congress(y) + (own?.t ?? ''); if (exact === k) return; if (exact) sm.precise(null); exact = k; if (leg ? !newest(st, kind, y) : y < 2022 && !own) return
  try {
    if (own) { const [{ ask }, { unrle }, z, m] = await Promise.all([import('./ask.js'), import('./plan.js'), import('./shape.js'), maps.one(own.id)]), t = await ask({ do: 'base', st }); if (!m || exact !== k || S.draw) return; return sm.precise(st, Uint16Array.from(unrle(m.a)), [], { type: 'MultiPolygon', coordinates: z.shapeOf(z.trace(t, () => 0, 1), 0).map(p => [p[0]]) }) }
    const { ask } = await import('./ask.js'), [o, t, z] = await Promise.all([load(`data/official/${st}.json`), ask({ do: 'base', st }), import('./shape.js')]), key = leg ? kind === 'U' ? 'upper' : 'lower' : y < 2024 && o.c2022 ? 'c2022' : y > 2024 && REDREW.includes(st) ? 'c2026' : o.c2021 ? 'c2021' : 'c2024', x = o[key], { unrle } = await import('./plan.js'); if (x?.b) await ask({ do: 'few', st, key, units: Object.keys(x.b).map(Number), quiet: 1 }).catch(() => 0); if (exact !== k || S.draw) return
    const list = races(st), edge = z.trace(t, () => 0, 1), by = leg && order(st, kind), ours = l => Uint16Array.from(by ? unrle(l).map(d => by[d - 1] ?? 0) : unrle(l)); if (leg && !x) return; sm.precise(st, x ? ours(x.a) : new Uint16Array(t.n).fill(list[0].d), Object.entries(x?.b ?? {}).map(([u, r]) => ({ u: +u, d: ours(r) })), { type: 'MultiPolygon', coordinates: z.shapeOf(edge, 0).map(p => [p[0]]) })
  } catch { if (exact === k) exact = '' }   // offline: the light shapes stay
}

// ---- one step ahead of him ----
// When nothing is happening, WarPig gets ready for what he'll most likely open next, out of sight. saver: he has asked the browser to go easy on data, or there's hardly any memory
const saver = () => !!navigator.connection?.saveData || navigator.deviceMemory <= 2, idly = f => (window.requestIdleCallback ?? (g => setTimeout(g, 60)))(f, { timeout: 1500 }); let nextUp = 0
// The map takes the longest to start, so it starts while the home screen is up: behind it, out of sight, with one state already in place. That's the state of his last drawing, or Virginia, until he points at another one
let stood = '', meant = ''; const wings = v => { const s = $('state'); s.classList.toggle('wings', v); s.hidden = v && !sm?.map && !meant }   // wings: laid out at its full size, but not shown
async function standBy(st) {
  if (S.st || S.draw || stood === st && shownLines.startsWith(st) || !STATES[st] || saver() || !graphics()) return; meant = st; const still = () => !S.st && !S.draw && meant === st
  try { wings(true); $('state').hidden = false; const m = await mapPart(); if (!still()) return; if (stood === '') { hooks(); m.look() } shownLines = stood = ''; await stateLines(st, still); if (still() && shownLines.startsWith(st)) stood = st } catch { stood = '' /* it's only a head start */ }
}
let intent = 0; const intend = (st, ms) => { clearTimeout(intent); if (st && st !== S.st && !saver()) intent = setTimeout(() => keys.shift ? intend(st, 250) : idly(() => S.st ? Promise.all([us.lines(st), us.whole(st)]).catch(() => 0) : standBy(st)), ms) }
// He's looking at something that opens a drawing: get its state, the precincts and the map itself ready. m: a saved map, or { blank: 1 }
export async function readyFor(st, m) {
  if (saver() || S.draw || !st) return; try { if (!S.st) { clearTimeout(intent); await standBy(st) } const d = await drawPart(), still = () => !S.draw && (S.st ? S.st === st : stood === st); await d.ahead(st, still, m) } catch { /* it's only a head start */ }
}
// Every window's own part, one at a time, once there's nothing better to do. Then a tap only has to show it
let stirred = 0; addEventListener('pointermove', e => { stirred = performance.now(); shifted(e) }, { passive: true, capture: true }); addEventListener('pointerdown', shifted, { passive: true, capture: true })
let going = false   // a new version is about to take over, so nothing more is loaded ahead
const calm = async () => { if (going) return new Promise(() => 0); for (let i = 0; i < 12 && performance.now() - stirred < 130; i++) await new Promise(r => setTimeout(r, 90)); return new Promise(r => idly(r)) }   // not while the mouse is on the move, unless it goes on and on
async function others() { if (saver()) return; await calm(); await game().then(g => g.prepare(calm)).catch(() => 0); for (const f of [() => import('./mymaps.js'), () => import('./prefs.js'), () => import('./help.js'), () => import('./law.js'), extras, () => import('./charts.js'), () => import('./words.js'), () => import('./offline.js'), () => import('./compare.js')]) { await calm(); await f().catch(() => 0) } }
function lookAhead(ms = 450) { clearTimeout(nextUp); if (!S.st || S.draw || saver()) return; const st = S.st, still = () => S.st === st && !S.draw && !going && !sm.flying() && !lean?.showing(); nextUp = setTimeout(() => idly(async () => { if (still()) try { await (await drawPart()).ahead(st, still) } catch { /* it's only a head start */ } }), ms) }
// ---- opening and closing a state ----
// State maps need 3D graphics. Without them he's told why, and stays on the national map, which needs none.
let able; const graphics = () => able ??= (() => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } })()
class Told extends Error {}   // he has already seen a message, so nothing else needs to say more
addEventListener('unhandledrejection', e => { if (e.reason instanceof Told) e.preventDefault() })
async function stay(why) {
  S.st = null; document.body.classList.remove('instate'); $('us').style.display = ''; $('state').hidden = true; stood = ''; if (!closing) history.replaceState(null, '', home()); await paint()
  dialog(why ? `<h2>That state didn\u2019t open</h2><p>${esc(why)}</p><p>Check the connection, then try again.</p><div class="row"><button data-x>OK</button></div>` : '<h2>This browser can\u2019t open a state</h2><p>State maps draw real terrain, which needs 3D graphics (WebGL 2). This browser has them turned off or doesn\u2019t have them. The national map still works here.</p><p>On a Mac or PC, open Chrome\u2019s Settings, choose System, turn on \u201CUse graphics acceleration when available,\u201D then relaunch. On a Chromebook, restart it and install any update.</p><div class="row"><button data-x>OK</button></div>'); throw new Told()
}
// On the way to a drawing: the state's own screen would be gone before he saw it, so it isn't drawn. Unless the precincts aren't here yet, because then it's what he sees while they come
export async function through(st) { if (S.st === st) return; const here = st && await Promise.race([import('./plan.js').then(p => p.land(st)).then(() => true, () => false), new Promise(r => setTimeout(r, 90, false))]); return go(st, here) }
export async function go(st, on, exact1) {   // exact1: a link or a reload asked for this very year
  if (st && !graphics()) await stay()
  hover(null, 'force'); us.mark(); lean?.explore(false); blur(); if (S.draw) await leaveDraw(); const from = S.st; if (st) st = within(st, shown().y); sides(st); if (from !== st) { S.race = 0; county = null; if (LEG(S.k) && !S.cmp && S.src !== 'mine' && !exact1) lately(st, from) } S.st = st; note(null); $('view').hidden = true
  document.body.classList.toggle('instate', !!st); $('us').style.display = st ? 'none' : ''; clearTimeout(intent); meant = ''; wings(!st)
  if (st) { const set = stood === st; if (!set) shownLines = ''; stood = ''; await during(mapPart()).catch(e => stay(/webgl/i.test(e.message) ? '' : e.message)); hooks(); set ? sm.refit() : sm.look(); if (!wired) { wired = true; sm.map.on('moveend', () => { sharpen(); address() }) } } else if (sm) { sm.stopFlight(); sm.set('extra'); sm.set('other'); if (sm.is3d()) sm.solid(false) }
  // one step of history while a state is open, so the Back button or a back swipe closes it instead of leaving
  if (st && !from && !history.state?.in) { history.replaceState(null, '', home()); history.pushState({ in: 1 }, '', '#' + st) } else if (st) history.replaceState(history.state, '', '#' + st); else if (history.state?.in) { closing = true; history.back() } else history.replaceState(null, '', home())
  if (on) return
  try { await during(paint()); lookAhead() } catch (e) { if (!st || e instanceof Told) throw e; await stay(/fetch|network|json/i.test(e.message) ? `${STATES[st]} isn\u2019t on this computer yet, and it needs the internet the first time.` : e.message) }
}
// A legislature that wasn't up opens on its last election: Virginia's 2025 when the country is on 2026. Closing the state goes back to the year he was on
function lately(st, from) {
  const was = nearest(S.k, S.want), e = st ? elections(st, S.k) : [], y = e.findLast(y => y <= was) ?? was; if (st || from) S.year = y; if (y === was) return
  say(`${STATES[st]}\u2019s ${chamber(st, S.k)} wasn\u2019t up in ${was}. This is its ${y} election`)
}
function under(p) {   // which district is at this point: answered from the lines themselves, so it works in 3D too
  const f = sm.map.queryRenderedFeatures([p.x, p.y], { layers: sm.colored() })[0]; return f ? f.properties.d ?? f.id : null
}
export function hooks() {
  const at = p => { const r = $('map').getBoundingClientRect(); return { clientX: r.left + p.x, clientY: r.top + p.y } }, on = sm.on; for (const k in on) delete on[k]
  sm.controls.drawing = false; $('map').className = ''; sm.unseen(); for (const k of ['blocks', 'city']) sm.see(k, false); for (const k of ['mesh', 'fine']) sm.edge(k, false); sm.fills(true); sm.pick(null)
  let aimed = null, soon = 0; const pick = d => { aimed = d; if (!soon) soon = requestAnimationFrame(() => setTimeout(() => { soon = 0; sm.pick(aimed) })) }, spot = d =>   // pick: the outline comes right after the card. The map takes longer to draw than the card does, and would hold it back
    LEG(shown().k) ? [S.st, d || null] : shown().k === 'H' ? [S.st, d] : county ? [S.st, d, 1] : [S.st, S.race || null]
  on.hover = p => { if (leaning()) return lean.under(p); const d = under(p); pick(d); hover(d === null ? null : spot(d), at(p)) }; on.leave = () => { if (leaning()) return lean.away(); pick(null); hover(null) }
  on.tap = p => { if (leaning()) return lean.under(p); const d = under(p); pick(d); if (d === null) return hover(null, 'force'); if (S.edit) return edit([S.st, byDistrict(shown().k) ? d : S.race ?? 0], at(p)); if (sm.controls.kind !== 'mouse' && sm.controls.kind !== 'trackpad') hover(spot(d), at(p), true) }
  on.hold = p => { if (leaning()) return lean.under(p); const d = under(p); if (d !== null) hover(spot(d), at(p), true) }
}

// ---- editing results ----
const STEPS = () => [S.margins.safe, S.margins.likely, S.margins.lean, .1]
function edit([st, d], e) {   // give a seat to the chosen party, or open the form that types every candidate's share
  const leg = LEG(shown().k), l = leg && d !== null ? here(st, d).l : races(st), r = d === null ? main(st) : l.find(x => x.d === d) ?? l[0]; if (!r) { if (leg && d) say('Nobody ran for that seat in this election'); return hover([st, d], e) } const k = id(st, r.d, r.k), p = S.pick, each = f => Object.fromEntries((leg ? l : [r]).map(r => [id(st, r.d, r.k), f(r)]))   // a legislature's district can hold more than one race
  if (keys.alt && keys.shift) put(each(() => r.off ? null : 'off'))
  else if (S.edit === 'share') { cards.settle(); hover([st, r.d], e, true); cards.form(st, r.d, () => { H.hidden = true; H.className = ''; now = null; paint() }); size = null; place(e, true); return }
  else if (keys.shift) return ask(k, r)
  else if (!p) put(each(() => 0))
  else { const steps = STEPS(), at = r.w === p && r.edited ? steps.findIndex(x => (r.m ?? 100) >= x - 1e-6) : -1, m = steps[(at + 1) % 4]; put(each(() => p === 'D' ? m : p === 'R' ? -m : { w: p, m })) }
  paint(); now = null; hover(d === null ? [st, null] : [st, r.d], e)   // the card shows what the click did
}
function ask(k, r) {
  const two = !S.pick || S.pick === 'D' || S.pick === 'R', m = r.w === 'R' ? -(r.m ?? 100) : r.m ?? 100
  dialog(`<h2>${k}</h2><form method="dialog"><label>${two ? 'Margin in points (above 0 is Democratic, below 0 is Republican)' : `Points ahead for the ${esc(party(S.pick))} party`}<input id="v" type="number" step="0.1" value="${(two ? m : Math.abs(m)).toFixed(1)}" autofocus></label><div class="row"><button class="go1" value="ok">Save</button><button value="reset">Use the real result</button><button value="no">Cancel</button></div></form>`, d => { d.onclose = () => { if (d.returnValue === 'ok') { const v = Math.max(-100, Math.min(100, +d.querySelector('#v').value)); if (isFinite(v)) put({ [k]: two ? v : { w: S.pick, m: Math.abs(v) } }) } else if (d.returnValue === 'reset') put({ [k]: null }); d.onclose = null; d.returnValue = ''; paint() } })
}
// Copy starts a new map from whatever is on screen. On a map of his own it goes back to editing that one
export async function startEdit(kind) {
  if (S.src !== 'mine' || !S.chart) await start(); S.cmp = null; S.edit = kind; if (S.st && lean?.showing()) lean.explore(false); const t = tally(everyone()), [w] = Object.entries(t.by).map(([p, a]) => [p, a.reduce((x, y) => x + y, 0)]).sort((a, b) => b[1] - a[1])[0] ?? ['D']; S.pick = w; await paint(); if (!S.set.taught) { S.set.taught = 1; keep(); say(kind === 'margin' ? 'Click a seat to give it to the selected party. Click again for a smaller margin' : 'Click a seat to type each candidate\u2019s share') }
}
const done = () => { cards.settle(); S.edit = null; paint() }
export async function startDraw(o) { const st = S.st; if (!st) { const l = dialog(`<h2>Draw districts</h2><label>State<select id="w">${EVERY.map(([k, n]) => `<option value="${k}" ${k === 'VA' ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div class="row"><button class="go1" id="k">Open</button><button data-x>Cancel</button></div>`); l.querySelector('#k').onclick = async () => { const s = l.querySelector('#w').value; l.close(); await go(s); startDraw(o) }; return } S.edit = null; S.cmp = null; hover(null, 'force'); lean?.explore(false); blur(); const d = await during(drawPart()); if (S.st === st) await d.start(st, o) }   // unless he has gone somewhere else by now
export async function leaveDraw(all, back, on) { await draw.stop(all); if (!back) history.replaceState(history.state, '', S.st ? '#' + S.st : home()); shownLines = ''; hooks(); if (on) return; await paint(); lookAhead() }
const home = () => location.pathname + location.search
// The address keeps the office, the election, the place and the view, so a copied link opens on the same map
let noting; export function address(now) {
  clearTimeout(noting); if (S.draw) return; const say1 = () => { const { k, y, chart } = shown(), b = against(), dist = !S.st && byDistrict(k) && S.set.national === 'districts', at = S.st && sm?.map && !sm.flying() ? sm.whereAt() : ''; if (chart || b?.chart) return `${home()}${S.st ? `#${S.st}${at}` : ''}`   // his own maps come back by themselves
    return `${home()}${S.st || y !== LAST || k !== 'H' || b || dist ? `#${S.st ?? 'US'}${k === 'H' ? '' : '-' + k}-${y}${b && !b.chart && !chart ? `-vs-${b.k === k ? '' : b.k}${b.y}` : ''}${dist ? '-districts' : ''}${at}` : ''}` }
  if (now) return say1(); noting = setTimeout(() => { if (S.draw || closing) return; const a = say1(); if (a !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', a) }, 400)
}
export function setLines(k) { shownLines = k }

// ---- the top bar ----
// Moving to another election or office leaves a map of his own, which stays saved
const leaveMine = () => { cards.settle(); S.edit = null; if (S.src === 'mine') show(null) }
export function year(y, keepWant) { leaveMine(); const l = yearsOf(S.k); S.year = l.includes(y) ? y : nearest(S.k, y); if (!keepWant) S.want = S.year; if (S.cmp && S.cmp === S.k + S.year) S.cmp = prior(S.k, S.year) ? S.k + prior(S.k, S.year) : null; hover(null, 'force'); return paint() }
export async function kind(k) { if (k === S.k && S.src !== 'mine') return; if (LEG(k) && !known()) await during(legs()).catch(() => 0); leaveMine(); const b = against(); S.k = k; S.year = nearest(k, S.want); if (LEG(k) && S.st) lately(S.st, S.st); S.race = 0; if (b && (kin(b.k) !== kin(k) || b.chart)) S.cmp = null; else if (b) S.cmp = k + nearest(k, b.y); if (S.cmp === S.k + S.year) S.cmp = null; hover(null, 'force'); lean?.explore(false); return paint() }
export async function jump(k, y, st) { leaveMine(); S.cmp = null; S.k = k; S.race = 0; S.year = yearsOf(k).includes(y) ? y : nearest(k, y); S.want = S.year; if (S.year !== y && ALLOFF(k, y)) { S.set.cycle = 1; S.year = S.want = y } hover(null, 'force'); if (st !== undefined && S.st !== st) await go(st); else await paint() }
const ALLOFF = (k, y) => (k === 'S' || k === 'G') && y % 2
// Shows one race and its card, from a list
export async function lookAt(r) {
  const by = byDistrict(r.k), leg = LEG(r.k), g = leg ? shape(r.d) : r.d; if (by) { if (S.set.national === 'districts' && !S.st || S.st === r.st) { /* it's already on screen */ } else await go(r.st) } else if (S.st && S.st !== r.st) await go(null)
  if (S.st) { const f = by ? (await us.lines(S.st))?.features.find(f => f.properties.d === g) ?? null : null, at = f ? sm.spot(f.geometry) : sm.map.getCenter().toArray(), q = sm.map.project(at), b = $('map').getBoundingClientRect(); return hover(by && (!leg || r.d) ? [r.st, r.d] : [r.st, r.d || null], { clientX: b.x + q.x, clientY: b.y + q.y }, true) }
  const e = $('us').querySelector(by && S.set.national === 'districts' ? `.ds[data-s="${r.st}"][data-d="${g}"]` : `.st[data-s="${r.st}"]`) ?? $('us').querySelector(`.sm[data-s="${r.st}"]`) ?? $('stage'), b = e.getBoundingClientRect(); us.mark([r.st, by && S.set.national === 'districts' ? r.d : null]); hover([r.st, by && (!leg || r.d) ? r.d : r.d || null], { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }, true)
}

$('bLogo').onclick = () => about()
let closing = false
addEventListener('popstate', async () => {
  if (closing) { closing = false; return } if (!$('play').hidden || !$('book').hidden) { $('play').hidden ? (await import('./law.js')).shut() : (await game()).shutScreen(); if (S.st) history.pushState({ in: 1 }, '', S.draw ? '#d=' + S.draw.id : '#' + S.st); return } if (history.state?.in || location.hash.length > 1) return        // a new link: hashchange opens it
  if (S.draw) { await leaveDraw(false, true); history.pushState({ in: 1 }, '', '#' + S.st) } else if (S.st) go(null)
})
menuButton($('bKind'), () => ORDER.map(k => ({ t: OFFICE[k], s: `${yearsOf(k)[0]} to ${last(k)}`, on: S.k === k, go: () => kind(k), near: LEG(k) ? () => need(k + nearest(k, S.want)).catch(() => 0) : undefined })), () => kind(CYCLE[(CYCLE.indexOf(S.k) + 1) % CYCLE.length]))
// The elections to step through. In a state, a legislature's are its own: every other year in Virginia, and not the ones between
const steps = () => LEG(S.k) && S.st && elections(S.st, S.k).length ? elections(S.st, S.k) : yearsOf(), at = l => { const i = l.indexOf(S.year); return i >= 0 ? i : l.findLastIndex(y => y < S.year) + .5 }   // between two of them, .5
menuButton($('bLevel'), () => [{ t: 'United States', on: !S.st, go: () => go(null) }, { t: 'Virginia', on: S.st === 'VA', go: () => go('VA'), near: () => intend('VA', 110) }, ...EVERY.filter(([k]) => k !== 'VA').map(([k, n], i) => ({ t: n, cut: !i, on: S.st === k, go: () => go(k), near: () => intend(k, 110) }))], () => S.draw || go(S.st ? null : 'VA'))
menuButton($('bYear'), () => S.draw ? draw.voteMenu() : [...yearsOf()].reverse().map(y => ({ t: y, s: LEG(S.k) && S.st && !elections(S.st, S.k).includes(y) ? 'not up' : undefined, on: shown().y === y, cut: S.k === 'H' && y === 1974, go: () => year(y) })), () => { if (S.draw) return; const l = steps(), i = Math.ceil(at(l)); year(i > 0 ? l[i - 1] : l.at(-1)) })
// Past Elections, his own results maps, and his drawings
let mine = []; export const fetchMine = () => charts.all().then(l => { mine = l }).catch(() => 0); fetchMine(); addEventListener('elsewhere', fetchMine)
const openChart = c => { S.edit = null; S.cmp = null; show(c); hover(null, 'force'); paint() }
const sources = () => { fetchMine(); const l = S.chart && !mine.some(c => c.id === S.chart.id) ? [S.chart, ...mine] : mine; return [{ i: '\u{1F5F3}\uFE0F', t: 'Past Elections', s: `${yearsOf(S.k)[0]} to ${last(S.k)}`, on: S.src === 'past' && !S.draw && !S.cmp, go: async () => { if (S.draw) await leaveDraw(); leaveMine(); S.cmp = null; paint() } }, ...l.slice(0, 4).map((c, i) => ({ i: '\u{1F4DD}', t: c.name, s: `${OFFICE[c.k]} ${c.y}`, cut: !i, on: S.src === 'mine' && S.chart?.id === c.id && !S.draw, go: async () => { if (S.draw) await leaveDraw(); openChart(S.chart?.id === c.id ? S.chart : c) } })), { i: '\u{1F4CB}', t: l.length ? 'All Results Maps\u2026' : 'My Results Maps\u2026', cut: !l.length, go: results }, { i: '\u{1F5FA}\uFE0F', t: 'My Drawings\u2026', cut: true, go: library }, { i: '\u2795', t: 'New Drawing\u2026', go: () => startDraw({ ask: true }) }, { i: '\u{1F4C2}', t: 'Open a File\u2026', go: () => $('file').click() }] }
const box1 = () => import('./charts.js'), results = async () => (await box1()).library()
menuButton($('bSource'), sources, () => { if (S.draw) return; if (S.src === 'mine') { leaveMine(); return paint() } const c = S.chart ?? mine.find(c => c.k === S.k) ?? mine[0]; c ? openChart(c) : results() })
menuButton($('bMargins'), () => S.draw ? draw.shiftMenu() : S.edit ? [
  ...[1, 5, 15].map(n => ({ t: `Shift All +${n}`, s: `toward ${party(S.pick ?? 'D')}`, stay: true, go: () => move(n) })),
  { html: '<span>Shift by</span><input type="number" step="0.1" aria-label="Points to shift">', bind: e => e.querySelector('input').onkeydown = v => { if (v.key === 'Enter') { move(+v.target.value); shut() } } }, ...[['Shift by Tipping Point', tipping()], ['Shift by National Vote', swing()]].map(([t, v], i) => ({ t, s: v ? leadOf(v.w, v.m) : 'unknown', off: !v, cut: !i, go: () => { shift(-v.m, v.w, Object.keys(PLACES)); paint() } })), { t: 'Undo', cut: true, off: !S.chart?.u?.length, stay: true, go: () => { undo(); paint(); again1() } }, { t: 'Redo', off: !S.chart?.r?.length, stay: true, go: () => { redo(); paint(); again1() } }]
  : [['safe', 'Safe'], ['likely', 'Likely'], ['lean', 'Lean']].map(([k, n]) => ({ html: `<span style="border-left:18px solid ${SHADE.D[{ safe: 1, likely: 2, lean: 3 }[k]]};border-right:18px solid ${SHADE.R[{ safe: 1, likely: 2, lean: 3 }[k]]};padding:0 8px">${n}</span><input type="number" min="0" max="100" step="0.5" value="${S.margins[k]}">`, bind: e => e.querySelector('input').onchange = v => { S.margins[k] = Math.max(0, +v.target.value || 0); paint() } })).concat([{ t: 'Standard 15, 5, 1', cut: true, on: S.margins.safe === 15, go: () => preset(15, 5, 1) }, { t: 'Alternate 5, 3, 1', on: S.margins.safe === 5 && S.margins.likely === 3, go: () => preset(5, 3, 1) }]))
const again1 = () => $('bMargins').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
const move = n => { shift(n, S.pick ?? 'D', S.st ? [S.st] : Object.keys(PLACES)); paint() }, preset = (a, b, c) => { S.margins = { safe: a, likely: b, lean: c }; paint() }
const pickSet = (k, name, opts, then) => ({ i: SIGN[k], t: name, s: opts.find(o => o[0] === S.set[k])?.[1], stay: true, go: () => { S.set[k] = opts[(opts.findIndex(o => o[0] === S.set[k]) + 1) % opts.length][0]; keep(); sm?.map && sm.look(); then?.(); paint(); menuOpen() ? again(settings()) : open($('bSettings'), settings()) } })
const slide = (k, name, min, max, step, unit) => ({ html: `<span><em aria-hidden="true">${{ height: '\u{1F3D4}\uFE0F', strength: '\u{1F3A8}' }[k] ?? ''}</em>${name}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${S.set[k]}" aria-label="${name}"><small>${S.set[k]}${unit}</small>`, bind: e => e.querySelector('input').oninput = v => { S.set[k] = +v.target.value; e.querySelector('small').textContent = S.set[k] + unit; keep(); sm?.map && sm.look() } })
const YN = [[1, 'Shown'], [0, 'Hidden']]
const ART = {
  plain: '<rect width="44" height="30" rx="4" fill="#4f74bd"/><path d="M22 0h18a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H16l4-9-3-8 8-6z" fill="#c8505a"/><path d="m16 30 4-9-3-8 8-6-3-7" fill="none" stroke="#17181c" stroke-width="1.800"/>',
  peaks: '<rect width="44" height="30" rx="4" fill="#7b7d85"/><path d="M0 24 10 11l7 8 9-14 18 19v6H0z" fill="#5b5d64"/><path d="m26 5 6 6-5 1-3-3zM10 11l3 3-4 1z" fill="#c9cbd2"/>',
  streets: '<rect width="44" height="30" rx="4" fill="#f4f2ed"/><path d="M0 0h15v12H0z" fill="#c8e6c0"/><path d="M27 30c2-7 9-9 17-9v9z" fill="#a4d2ec"/><path d="M0 16 44 9M17 0l6 30M32 0l3 22" stroke="#cbc5ba" stroke-width="4"/><path d="M0 16 44 9M17 0l6 30M32 0l3 22" stroke="#fff" stroke-width="2.600"/><path d="M0 26 30 0" stroke="#d9953a" stroke-width="4.600"/><path d="M0 26 30 0" stroke="#fbc570" stroke-width="3"/>',
  topo: '<rect width="44" height="30" rx="4" fill="#6f955b"/><path d="M8 30C6 16 16 6 28 8s14 12 12 22z" fill="#a9a866"/><path d="M15 30c-1-9 5-15 13-14s8 8 7 14z" fill="#bd9a5e"/><path d="M8 30C6 16 16 6 28 8s14 12 12 22M15 30c-1-9 5-15 13-14s8 8 7 14M21 30c0-5 3-8 7-7s4 4 3 7M2 26C1 10 14 0 30 2" fill="none" stroke="#4d3a22" stroke-width="1" opacity=".7"/>',
  sat: '<rect width="44" height="30" rx="4" fill="#3d5a37"/><path d="M0 0h17v13H0z" fill="#7d8a4e"/><path d="M19 0h12v9H19z" fill="#a59a63"/><path d="M0 15h13v15H0z" fill="#56703f"/><path d="M44 6C33 9 36 17 27 20s-6 6-8 10h25z" fill="#23445a"/><path d="M0 14 44 2M18 0l-3 30" stroke="#d8d3c4" stroke-width="1.200"/>'
}
const BACK = [['plain', 'Plain', 'just the map'], ['streets', 'Streets', 'roads and places'], ['topo', 'Topographic', 'heights and contours'], ['sat', 'Satellite', 'photos from above']]; export const back0 = () => S.set.topo ? 'topo' : S.set.sat ? 'sat' : S.set.streets ? 'streets' : 'plain', backdrop = k => { if (sm?.map) sm.backdrop(k); else { S.set.topo = k === 'topo' ? 1 : 0; S.set.streets = k === 'streets' ? 1 : 0; S.set.sat = k === 'sat' ? 1 : 0; keep() } }
const SIGN = { relief: '\u26F0\uFE0F', ev: '\u{1F5F3}\uFE0F', heldMap: '\u{1F512}', heldLeg: '\u{1F512}', heldPie: '\u{1FA91}', cycle: '\u{1F5D3}\uFE0F', pie: '\u{1F967}', ballot: '\u{1F3F7}\uFE0F', houses: '\u{1F3D9}\uFE0F', national: '\u{1F1FA}\u{1F1F8}', seats: '\u{1F9EE}', flips: '\u{1F504}', date: '\u{1F4C5}' }
// N turns the population numbers on and off: the ones he last used, or all four levels
function numbers() { const all = ['popC', 'popT', 'popP', 'popB'], on = all.filter(k => S.set[k]); if (on.length) { S.set.popWas = on.join(); for (const k of on) S.set[k] = 0 } else { const was = S.set.popWas.split(',').filter(k => all.includes(k)); for (const k of was.length ? was : all) S.set[k] = 1 } keep(); sm.look(); draw?.relist(); say(on.length ? 'Population numbers off' : 'Population numbers on. Zoom in for precincts and blocks') }
export const CHOICES = { national: ['National View', [['totals', 'Show Totals'], ['districts', 'Show Districts']]], seats: ['Seat Totals', [['state', 'Selected State'], ['all', 'All Seats']]], ev: ['Viewing Type', [['state', 'State Votes'], ['cast', 'Official EVs']]], heldMap: ['Map Held Seats', YN], heldLeg: ['Map Held Districts', YN], heldPie: ['Pie Held Seats', YN], cycle: ['Off Cycle Elections', YN], flips: ['Flip States', YN], pie: ['Pie Style', [['margins', 'Margins'], ['votes', 'Popular Vote'], ['both', 'All Data']]], ballot: ['Party Affiliations', [[0, 'Caucus'], [1, 'Ballot']]], date: ['Date Format', [[0, 'MM/DD/YYYY'], [1, 'DD/MM/YYYY'], [2, 'YYYY/MM/DD']]] }
const MINE = { H: ['national', 'seats', 'flips', 'pie', 'ballot', 'date'], P: ['ev', 'flips', 'pie', 'date'], S: ['heldMap', 'heldPie', 'cycle', 'flips', 'pie', 'ballot', 'date'], G: ['heldMap', 'heldPie', 'cycle', 'flips', 'pie', 'date'], U: ['national', 'seats', 'heldLeg', 'heldPie', 'flips', 'pie', 'date'] }; MINE.L = MINE.U
const settings = () => [...(S.draw ? [] : MINE[shown().k].map(k => pickSet(k, ...CHOICES[k]))),
  ...(S.st ? [{ i: '\u{1F5FA}\uFE0F', t: 'Background Map', s: BACK.find(b => b[0] === back0())[1], cut: !S.draw, stay: true, go: () => { backdrop(BACK[(BACK.findIndex(b => b[0] === back0()) + 1) % BACK.length][0]); draw?.relist(); again(settings()) } }, pickSet('relief', 'Mountains', YN, () => draw?.relist()), pickSet('houses', '3D Buildings', YN), slide('height', 'Height in 3D', 1, 5, .5, 'x'), slide('strength', 'Color Strength', 40, 100, 2, '%'), { i: '\u{1F465}', t: 'Population Numbers', s: ['popC', 'popT', 'popP', 'popB'].some(k => S.set[k]) ? 'Shown' : 'Hidden', stay: true, go: () => { numbers(); again(settings()) } }] : [{ ...pickSet('relief', 'Mountains', YN), cut: true }]),
  { i: '\u2699\uFE0F', t: 'All Settings\u2026', cut: true, go: () => prefs() }]
export const prefs = async topic => (await import('./prefs.js')).settings(topic)
export const openPicker = () => $('file').click(), help = async () => (await import('./help.js')).keys()
// Something in Settings changed, here or in another tab: put it on screen everywhere
export async function settled() { dye(); dress(); if (!yearsOf(S.k).includes(S.year)) S.year = nearest(S.k, S.year); if (sm?.map) sm.look(); if (S.draw) draw.recount(); lean?.again(); await paint(); draw?.relist() }
addEventListener('settled', () => settled())
// What Show Me opens, from the list of what's new
export async function play1(k) { if (['P', 'S', 'G', 'U', 'L'].includes(k)) { if (S.draw) await leaveDraw(); if (S.st) await go(null); return kind(k) } if (k === 'every') return story.ensure().then(() => story.large('H', 'US')); if (k === 'years') { if (S.draw) await leaveDraw(); return playYears() } if (k === 'results') return prefs('results'); if (k === 'charts') return results(); if (k === 'settings') return prefs('look'); if (k === 'keys') return help(); if (k === 'mymaps') return library(); if (k === 'atlas') return atlas1(); if (k === 'tour') return tour(); if (['campaign', 'today', 'packs', 'awards', 'looks'].includes(k)) return (await game()).open(k); if (k === 'tops' || k === 'votes') return showIn(k); return prefs(k) }
// What's New opens these two in a drawing: the one that's open, the last one, or a new one
async function showIn(k) {
  if (!S.draw) { const m = S.drew && await maps.one(S.drew.id).catch(() => null); if (!S.st) await go(m?.st ?? 'VA'); else if (m && S.st !== m.st) await go(m.st); await startDraw(m ? { map: m, kept: true } : { ask: true }) } if (!S.draw) return
  const d = drawing(); d.setView('map'); if (k === 'tops') return d.turnTo('tops'); d.turnTo('colors'); $('left').querySelector('[data-set=vote]')?.scrollIntoView({ block: 'center' })
}
menuButton($('bSettings'), settings, () => prefs())
const compare = (a, b) => { leaveMine(); S.cmp = b; if (a) { S.k = a[0]; S.year = S.want = +a.slice(1) } hover(null, 'force'); lean?.explore(false); paint() }
const withMine = async (c, over) => { cards.settle(); S.edit = null; if (over) { S.cmp = '#' + c.id; S.cmpc = c } else { show(c); S.cmp = c.k + c.y } hover(null, 'force'); await paint() }
menuButton($('bCompare'), () => {
  if (S.draw) return draw.compareMenu(); const a = shown(), b = against(), { k, y } = a, l = (LEG(k) && S.st ? elections(S.st, k) : yearsOf(k)).filter(x => x < y && (!LEG(k) || S.st || (y - x) % 2 === 0)).reverse(), own = mine.filter(c => c.k === k && c.id !== a.chart?.id)
  if (b) return [{ html: 'Each color shows how far a race moved, and toward whom', tag: 'p' }, { t: title(a), s: 'Show it alone', go: () => { S.cmp = null; paint() } }, { t: title(b), s: 'Show it alone', go: () => { if (b.chart) return openChart(b.chart); S.cmp = null; leaveMine(); S.k = b.k; year(b.y) } }, { t: 'Swap Maps', cut: true, off: !!a.chart && !!b.chart, go: () => { if (b.chart) { const c = b.chart, back = a.k + a.y; show(c); S.cmp = back; S.cmpc = null } else if (a.chart) { const c = a.chart; leaveMine(); S.k = b.k; S.year = S.want = b.y; S.cmp = '#' + c.id; S.cmpc = c } else { S.cmp = a.k + a.y; S.k = b.k; S.year = S.want = b.y } paint() } }, { t: 'Pick Two Maps\u2026', go: pickTwo }, { t: 'Stop Comparing', cut: true, go: () => { S.cmp = null; S.cmpc = null; paint() } }]
  return [{ html: 'Color each race by how far it moved', tag: 'p' }, { t: 'Pick Two Maps\u2026', go: pickTwo }, ...(a.chart ? [{ t: `${a.chart.name}`, s: `against ${a.y}`, cut: true, go: () => withMine(a.chart) }] : own.slice(0, 3).map((c, i) => ({ t: c.name, s: `against ${c.y}`, cut: !i, go: () => withMine(c) }))), ...l.map((x, i) => ({ t: `${x} to ${y}`, cut: !i, on: false, go: () => compare(a.chart ? null : k + y, k + x) }))]
})
function pickTwo() {   // any two elections of the same kind, or his own maps. President, Senate and governor can be set against each other
  fetchMine(); const a = shown(), b = against() ?? { k: a.k, y: prior(a.k, a.y) ?? a.y }, all = k => [...mine.filter(c => c.k === k).map(c => [`#${c.id}`, c.name]), ...yearsOf(k).slice().reverse().map(y => [k + y, String(y)])], offices = cur => ORDER.map(k => `<option value="${k}" ${k === cur ? 'selected' : ''}>${OFFICE[k]}</option>`).join(''), years = (k, cur) => all(k).map(([v, n]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(n)}</option>`).join('')
  const side = (i, x) => `<fieldset class="pick2"><legend>${i ? 'compared with' : 'This map'}</legend><select id="k${i}" aria-label="Office">${offices(x.k)}</select><select id="v${i}" aria-label="Map">${years(x.k, tag(x))}</select></fieldset>`, d = dialog(`<h2>Compare two maps</h2><div class="two">${side(0, a)}${side(1, b)}</div><p class="dim" id="pw"></p><div class="row"><button class="go1" id="ok">Compare</button><button data-x>Cancel</button></div>`), q = s => d.querySelector(s)
  const check = () => { const x = byDistrict(q('#k0').value); if (kin(q('#k0').value) !== kin(q('#k1').value)) { q('#k1').value = q('#k0').value; q('#v1').innerHTML = years(q('#k1').value) } q('#pw').textContent = x ? 'Districts are matched by number, so a new map can make a seat look like it moved.' : q('#k0').value === q('#k1').value ? '' : 'Different offices: this shows who ran ahead of their party in each state.'; q('#ok').disabled = q('#v0').value === q('#v1').value }
  for (const i of [0, 1]) { q(`#k${i}`).onchange = e => { q(`#v${i}`).innerHTML = years(e.target.value); if (!i && kin(e.target.value) !== kin(q('#k1').value)) { q('#k1').value = e.target.value; q('#v1').innerHTML = years(e.target.value); q('#v1').selectedIndex = Math.min(1, q('#v1').options.length - 1) } check() }; q(`#v${i}`).onchange = check } check()
  q('#ok').onclick = async () => { const [x, y] = ['#v0', '#v1'].map(s => q(s).value), get = v => mine.find(c => '#' + c.id === v); d.close(); cards.settle(); S.edit = null; if (get(x)) show(get(x)); else { leaveMine(); S.k = x[0]; S.year = S.want = +x.slice(1) } S.cmp = y; S.cmpc = get(y) ?? null; S.race = 0; if (S.st && lean?.showing()) lean.explore(false); hover(null, 'force'); await paint() }
}
menuButton($('bCopy'), () => S.draw ? [{ t: 'Save and Close', go: () => leaveDraw(true) }, { t: 'New Drawing\u2026', go: () => startDraw({ ask: true }) }] : S.src === 'mine' && S.chart ? [...(S.edit ? [{ t: 'Done Editing', go: done }] : []), { t: 'Edit by margin', on: S.edit === 'margin', go: () => startEdit('margin') }, { t: 'Edit by voteshare', on: S.edit === 'share', go: () => startEdit('share') }, { t: 'Rename\u2026', cut: true, go: async () => (await box1()).rename() }, { t: 'Copy to a New Map', go: async () => { await start(); paint(); say(`Copied to ${S.chart.name}`) } }, { t: 'Share Map', go: async () => copy(await (await box1()).link()) }, { t: 'Save as a File', s: LEG(S.chart.k) ? 'opens in any WarPig' : 'opens on his site too'.replace('his', 'JacksonJude\u2019s'), go: async () => LEG(S.chart.k) ? save(`${S.chart.name.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'map'}.json`, JSON.stringify({ app: 'warpig', charts: [{ ...S.chart, u: undefined, r: undefined }] }), 'application/json') : save(`${S.chart.name.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'map'}.json`, (await box1()).toJude(), 'application/json') }, { t: 'Clear Changes', cut: true, off: !Object.keys(S.chart.e).length, go: () => { put(Object.fromEntries(Object.keys(S.chart.e).map(k => [k, null]))); S.edit = null; paint(); say('Cleared. Undo brings them back') } }] : [{ html: 'Start a map of your own from this one', tag: 'p' }, { t: 'Edit by margin', go: () => startEdit('margin') }, { t: 'Edit by voteshare', go: () => startEdit('share') }, { t: 'New Results Map\u2026', cut: true, go: async () => (await box1()).fresh() }, { t: 'Draw districts', go: () => startDraw() }], () => { if (S.draw || S.edit) return S.draw ? 0 : done() })
menuButton($('bMaps'), () => [...(S.drew && S.draw?.id !== S.drew.id ? [{ t: 'Last Drawing', s: S.drew.n.length > 22 ? S.drew.n.slice(0, 21) + '\u2026' : S.drew.n, go: resume }] : []), { t: 'My Maps\u2026', go: library }, { t: 'Combine House Maps\u2026', s: 'all 435 seats', go: atlas1 }, { t: 'My Results Maps\u2026', go: results }, { t: 'Open a File\u2026', cut: true, go: openPicker }, { t: 'Save Everything to a File', go: backup }, { t: 'Automatic Backups\u2026', go: () => prefs('backup') }])
$('bName').innerHTML = icon('pencil'); $('bName').onclick = async () => S.draw ? draw.nameMap() : (await box1()).rename()
addEventListener('click', async e => { const k = e.target.closest?.('[data-word]')?.dataset.word; if (k) (await import('./words.js')).explain(k) })
addEventListener('saved', e => { const k = $('kept'); k.innerHTML = icon(e.detail ? 'saved' : 'saving'); k.title = e.detail ? 'Saved on this computer' : 'Saving'; k.setAttribute('aria-label', k.title) })
$('bMaps').innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/></svg>'
menuButton($('bExplore'), () => [['Fly Over Virginia', fly], ['Virginia Through Time', 'tour'], ['Challenges', async () => (await game()).open()], ['Rules Checker', 'rules'], ['Election Night', 'night'], ['Class Report', 'report'], ['What-If Systems', 'whatif'], ['Take the Tour', tour, 1], ['Glossary', async () => (await import('./words.js')).glossary()]].map(([t, f, cut]) => ({ t, cut: !!cut, go: async () => typeof f === 'string' ? (await extras())[f]() : f() })))
export const copy = async (t, why = 'The whole map is inside the link. Nothing was uploaded.') => { try { await navigator.clipboard.writeText(t); dialog(`<h2>Link copied</h2><p>${why}</p><div class="row"><button data-x>OK</button></div>`) } catch { dialog(`<h2>Copy this link</h2><label>Link<input readonly value="${esc(t)}"></label><div class="row"><button data-x>OK</button></div>`) } }
const partyRows = async b => { const m = await box1(), p = b.dataset.p, rows = () => m.colors(p, () => { const n = $('party').querySelector(`[data-p="${p}"]`); if (n) open(n, rows()) }); return rows() }, partyMenu = async b => { const l = await partyRows(b); if (b.isConnected) open(b, l) }
$('party').onclick = async e => { const b = e.target.closest('button'); if (!b || S.draw || !$('view').hidden) return; if ('add' in b.dataset) return (await box1()).addParty(); const p = b.dataset.p; if (!p) return; if (S.edit && !e.target.closest('[data-more]')) { S.pick = S.pick === p ? null : p; return paint() } partyMenu(b) }
let soonParty; $('party').addEventListener('pointerover', e => { const b = e.target.closest('[data-p]'); clearTimeout(soonParty); if (e.pointerType === 'mouse' && b && !S.draw && $('view').hidden) soonParty = setTimeout(() => partyMenu(b), 260) }); $('party').addEventListener('pointerleave', () => { clearTimeout(soonParty); if ($('party').contains(menuOpen())) later() })


// ---- the slider ----
let ticked = ''
function slider() {
  const { k, y, chart } = shown(), b = against(), l = yearsOf(k), e = $('date'), i = l.indexOf(y), up = LEG(k) && S.st ? elections(S.st, k) : null, sig = k + l.length + (up ? S.st : ''); if (ticked !== sig) { ticked = sig; e.max = l.length - 1; $('ticks').innerHTML = l.map((x, i) => `<i ${k === 'H' && x === 1976 ? 'class="era"' : l.length > 40 && x % 20 || up && !up.includes(x) ? 'class="low"' : ''} style="left:${i / (l.length - 1) * 100}%"></i>`).join('') }
  e.value = i < 0 ? l.length - 1 : i; e.disabled = !!chart; $('play1').disabled = !!chart || !!b; $('slide').classList.toggle('two', !!b); $('dateText').textContent = dateText(); e.setAttribute('aria-valuetext', dateText()); e.title = chart ? `${chart.name} starts from ${y}. Choose Past Elections to move through the years` : ''
  const e2 = $('date2'), t2 = $('dateText2'); e2.hidden = t2.hidden = !b; if (b) { const l2 = yearsOf(b.k); e2.max = l2.length - 1; e2.value = Math.max(0, l2.indexOf(b.y)); e2.disabled = !!b.chart; t2.textContent = b.chart ? b.chart.name : dateText(b.k, b.y); e2.setAttribute('aria-valuetext', t2.textContent) }
}
$('date').min = $('date2').min = 0; $('date').step = $('date2').step = 1
$('date').oninput = e => { halt(); year(yearsOf()[+e.target.value]) }
$('date2').oninput = e => { const b = against(), y = yearsOf(b.k)[+e.target.value], a = shown(); if (b.k === a.k && y === a.y && !a.chart) return; S.cmp = b.k + y; hover(null, 'force'); paint() }
// Play: every election in order, from the one on screen. At the end it starts over from the beginning
let playing = 0; const halt = () => { if (!playing) return; clearTimeout(playing); playing = 0; $('play1').setAttribute('aria-pressed', false); $('play1').setAttribute('aria-label', 'Play the years'); $('play1').innerHTML = icon('play') }
export async function playYears() {
  if (playing) return halt(); if (S.draw) return; leaveMine(); S.cmp = null; const l = steps(); if (S.year >= l.at(-1)) { S.year = l[0]; await paint() } if (!S.set.played) { S.set.played = 1; keep(); chip('Playing every election in order. Tap the button again to stop, or drag the slider to jump.') }
  playing = 1; $('play1').setAttribute('aria-pressed', true); $('play1').setAttribute('aria-label', 'Stop'); $('play1').innerHTML = icon('pause')
  const next = async () => { const l = steps(), i = Math.floor(at(l)); if (!playing || S.draw || S.edit || S.cmp || S.src === 'mine' || i < -1 || i >= l.length - 1) return halt(); need(S.k + l[i + 2]).catch(() => 0); const t = Date.now(); await year(l[i + 1]); if (playing) playing = setTimeout(next, Math.max(60, (S.st ? 1000 : 700) - (Date.now() - t))) }; playing = setTimeout(next, 500)
}
$('play1').innerHTML = icon('play'); $('play1').onclick = () => playYears()

// ---- round buttons ----
$('mClose').onclick = () => S.draw ? leaveDraw() : go(null); $('mIn').onclick = () => sm.zoom(1.7, null, 120); $('mOut').onclick = () => sm.zoom(1 / 1.7, null, 120); $('mFit').onclick = () => sm.goHome(); $('m3d').onclick = () => sm.solid(!sm.is3d()); $('mNorth').onclick = () => sm.north(); $('mLean').onclick = shadePrecincts
menuButton($('mTopo'), () => [{ html: 'Background map', tag: 'p' }, ...BACK.map(([k, t, s]) => ({ html: `<svg viewBox="0 0 44 30" aria-hidden="true">${ART[k]}</svg><span>${t}<small>${s}</small></span>`, tag: 'button', bind: e => { e.className = 'back'; e.setAttribute('role', 'menuitemradio'); e.setAttribute('aria-checked', back0() === k); e.onclick = () => { backdrop(k); shut() } } })), peaks()])
function peaks() {   // the mountains go over a plain map or streets. Topographic and 3D always have them, and a photo shows its own
  const b = back0(), photo = b === 'sat', must = !photo && (b === 'topo' || sm.is3d()), fixed = photo || must, on = must || !fixed && !!S.set.relief
  return { cut: true, tag: 'button', html: `<svg viewBox="0 0 44 30" aria-hidden="true">${ART.peaks}</svg><span>Mountains<small>${photo ? 'not over photos' : must ? `always on ${b === 'topo' ? 'here' : 'in 3D'}` : on ? 'on' : 'off'}</small></span>`, bind: e => { e.className = 'back'; e.setAttribute('role', 'menuitemcheckbox'); e.setAttribute('aria-checked', on); e.disabled = fixed; e.onclick = () => { S.set.relief = +!S.set.relief; keep(); sm.look(); draw?.relist(); shut() } } }
}
async function shadePrecincts() { if (S.draw) return draw.leanView(); if (S.edit || S.cmp) { cards.settle(); S.edit = null; S.cmp = null; await paint() } hover(null, 'force'); lean ??= await import('./lean.js'); await lean.explore() }

// ---- keyboard ----
const typing = e => { const { tagName: t, type: k, isContentEditable } = e.target; return /SELECT|TEXTAREA/.test(t) || isContentEditable || t === 'INPUT' && (k === 'checkbox' || k === 'radio' ? /^( |Arrow)/.test(e.key) : k !== 'range') }
addEventListener('keydown', e => {
  shifted(e); if (/^(Shift|Alt|Control|Meta|CapsLock)$/.test(e.key) || typing(e) || $('dlg').open) return   // held down, a key like these repeats many times a second
  if (!$('play').hidden) { if (e.key === 'Escape') game().then(p => p.shutScreen()); return }
  if (!$('book').hidden) { if (e.key === 'Escape') import('./law.js').then(l => l.shut()); return }
  const zy = (e.ctrlKey || e.metaKey) && !e.altKey ? e.key.toLowerCase() : ''; if (zy === 'z' || zy === 'y') { e.preventDefault(); const again = zy === 'y' || e.shiftKey; if (S.draw) again ? draw.redo() : draw.undo(); else if (S.src === 'mine' && S.chart && (again ? redo() : undo())) paint(); return }
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === '?') { e.preventDefault(); return help() }
  if (S.draw && draw.key(e)) return; if (!S.set.keys && /^[a-z0-9\[\]]$/i.test(e.key)) return
  const k = e.key, l = steps(), i = at(l), far = { H: 2, S: 3, G: 4, P: 5, U: 2, L: 2 }[S.k], step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -far, ArrowUp: far }[k]
  if (step && !S.draw && S.src !== 'mine' && !/^date/.test(e.target.id)) { e.preventDefault(); halt(); year(l[Math.max(0, Math.min(l.length - 1, step > 0 ? Math.floor(i + step) : Math.ceil(i + step)))]) }
  else if (k === 'Escape') { if (menuOpen()) shut(); else if (playing) halt(); else if (H.classList.contains('pin')) hover(null, 'force'); else if (!$('note').hidden) note(null); else if (S.edit) done(); else if (S.st) go(null) }
  else if (menuOpen() === $('bMargins') && (k === '1' || k === '2')) k === '1' ? preset(15, 5, 1) : preset(5, 3, 1)
  else if (S.edit && /^\d$/.test(k)) { const p = k === '0' ? null : $('party').querySelectorAll('[data-p]')[+k - 1]?.dataset.p; if (p !== undefined) { S.pick = S.pick === p ? null : p; paint() } }
  else if (k === ' ' && e.target.tagName !== 'BUTTON' && !S.draw && e.target.type !== 'range') { e.preventDefault(); playYears() }
  else if (k === 't') S.draw || kind(CYCLE[(CYCLE.indexOf(S.k) + 1) % CYCLE.length]); else if (k === 'v') S.draw || go(S.st ? null : 'VA')
  else if ({ m: 1, s: 1, c: 1 }[k]) { const b = $({ m: 'bMargins', s: 'bSource', c: 'bCompare' }[k]); menuOpen() === b ? shut() : b.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })) }
  else if (k === 'd') S.draw ? 0 : startDraw(); else if (k === 'l' && S.st) sm.topo(); else if (k === 'b' && S.st) backdrop(S.set.streets ? 'plain' : 'streets'); else if (k === 'p' && S.st) shadePrecincts(); else if (k === 'n' && S.st) numbers(); else if (k === '3' && S.st && !S.draw) sm.solid(!sm.is3d()); else if (k === 'Enter' && S.edit && e.target.tagName !== 'BUTTON') done()
})
addEventListener('keyup', shifted)

// ---- saved drawings, files and links ----
const atlas1 = async () => (await import('./atlas.js')).choose()
const library = async () => (await import('./mymaps.js')).library()
const backup = async () => (await import('./backup.js')).toFile()
// Shapes from a mapping program, which can be one zip or several files that go together
async function openShapes(all) {
  const l = await (await import('./layerfile.js')).open(all), x = l.find(x => x.geo?.features.length) ?? l.find(x => x.text !== undefined); if (!x) throw Error('There are no shapes in it.')
  await openMap(await (await drawPart()).read(x.text ?? '', x.geo ?? null, x.name + '.zip'), all[0].name)
}
async function openMap(m, name) { await through(m.st); await startDraw({ map: m, keep: true }); if (m.message) dialog(`<h2>Opened ${esc(name)}</h2><p>${esc(m.message)}</p><div class="row"><button data-x>OK</button></div>`) }
const unread = e => dialog(`<h2>That file didn\u2019t open</h2><p>${esc(e.message)}</p><p class="dim">WarPig opens Precinct Assignment and District Shapes files from Dave\u2019s, saved maps from JacksonJude\u2019s site, Districtr files, zipped shapefiles, KML, and its own backups.</p><div class="row"><button data-x>OK</button></div>`), guard = f => async () => { try { await f() } catch (e) { unread(e) } }
export async function openFile(f, rest = []) {
  const all = [f, ...rest]; try {
    if (all.some(x => /\.(zip|kmz|kml|shp|dbf|prj|cpg|shx)$/i.test(x.name))) { const go1 = guard(() => openShapes(all)); return S.draw ? (await import('./tops.js')).offer(all, all[0].name, go1) : go1() }
    const text = await f.text(); let j = null; if (/^\s*[{[]/.test(text)) j = JSON.parse(text)
    if (j?.app === 'warpig') {   // newer copies already here always win
      const have = new Map((await maps.all()).map(m => [m.id, m.updated])); let n = 0; const all = await maps.all(), old = new Map(all.map(m => [m.id, m])); for (const q of j.maps ?? []) { const m = tidy(q), o = m && old.get(m.id); if (!m || (m.medal && o ? o.medal > m.medal || o.medal === m.medal && (o.rank ?? -1e99) >= (m.rank ?? -1e99) : have.get(m.id) >= m.updated)) continue; await maps.put(m); if (!m.ch) n++ }
      const had = Object.keys(play.c).length; joinPlay(j.play); if (j.layers?.length) await (await import('./layerfile.js')).shelf.unpack(j.layers)
      const g = v => Number.isFinite(+v) ? Math.max(0, +v) : null, known = Object.fromEntries(Object.entries(j.set ?? {}).filter(([k, v]) => k in S.set && k !== 'hub' && typeof v === typeof S.set[k])); if (!known.flat) delete known.relief; Object.assign(S.set, known); for (const k in S.margins) S.margins[k] = g(j.margins?.[k]) ?? S.margins[k]
      for (const d of j.dates ?? []) if (/^\d{4}-\d\d-\d\d$/.test(d?.d) && d.n && !S.dates.some(x => x.d === d.d && x.n === d.n)) S.dates.push({ n: String(d.n).slice(0, 40), d: d.d }); const had2 = new Map((await charts.all()).map(c => [c.id, c.updated])); let g2 = 0; for (const q of [...(j.charts ?? []), ...(j.edits && Object.keys(j.edits).length ? [{ id: 'old-' + (j.saved ?? '').replace(/\W/g, ''), name: 'My results map', k: 'H', y: 2024, e: j.edits }] : [])]) { const c = tidyChart(q); if (c && Object.keys(c.e).length && !(had2.get(c.id) >= c.updated)) { await charts.put(c); g2++ } } fetchMine(); if (j.tones && typeof j.tones === 'object') { for (const [p, l] of Object.entries(j.tones)) if (/^[A-Z][A-Z0-9]{0,4}$/.test(p) && Array.isArray(l) && l.length === 5 && l.every(c => /^#[0-9a-f]{6}$/i.test(c))) S.tones[p] = l; dye() }
      keep(); dress(); await paint(); await library(); const more = Object.keys(play.c).length - had; return say(`${n + g2 === 1 ? 'Added 1 map' : `Added ${n + g2} maps`}${j.play ? more > 0 ? ` and ${more} ${more === 1 ? 'medal' : 'medals'}` : ', and your medals are up to date' : ''}`)
    }
    if (j?.mapData !== undefined || /^\uFEFF?date,/.test(text)) {   // saved from JacksonJude's site
      const m = await box1(), c = m.fromJude(text, j, f.name); if (!c) throw Error('It looks like a map from JacksonJude\u2019s site, but it has no races WarPig knows.'); const { note: t1, margins } = c; delete c.note; delete c.margins; if (S.draw) await leaveDraw(); if (S.st) await go(null); S.cmp = null; if (margins) S.margins = margins; await m.keepOne(c); await fetchMine(); await paint(); return dialog(`<h2>Opened ${esc(c.name)}</h2><p>${esc(t1)}</p><p class="dim">It\u2019s saved with your results maps. Press Edit to change it.</p><div class="row"><button data-x>OK</button></div>`)
    }
    const go1 = guard(async () => openMap(await (await drawPart()).read(text, j, f.name), f.name)); if (S.draw) { const t = await import('./tops.js'); if (t.fits(text, j)) return t.offer(all, f.name, go1) } return go1()
  } catch (e) { unread(e) }
}
$('file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) openFile(...split(f)) }
const split = f => [f[0], f.slice(1)]
addEventListener('dragover', e => { e.preventDefault(); $('drop').hidden = false }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').hidden = true }); addEventListener('drop', e => { e.preventDefault(); $('drop').hidden = true; const f = [...e.dataTransfer.files]; if (f.length) openFile(...split(f)) })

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
  const d = dialog(`<h2>WarPig</h2><p>Elections on real terrain, and district drawing for all 50 states, DC and Puerto Rico. Everything runs on this computer: no account, no ads, no tracking.</p><p class="dim">Version ${VERSION}, ${RELEASED}</p><div class="row"><button class="go1" id="ins" ${install ? '' : 'hidden'}>Install as an App</button><button id="nw">What\u2019s New</button><button id="tr">Take the Tour</button><button id="gl">Glossary</button><button id="ks">Shortcuts</button><button id="off">Offline States</button><button id="cd">Countdown Dates</button><button id="rp">Report a Problem</button><button id="cr">Credits</button></div><p class="dim">Inspired by <a href="https://map.jacksonjude.com" target="_blank" rel="noopener">JacksonJude\u2019s Election Map</a> and <a href="https://davesredistricting.org" target="_blank" rel="noopener">Dave\u2019s Redistricting</a>. Not affiliated with either.</p><div class="row"><button data-x>Close</button></div>`)
  const q = (k, f) => { d.querySelector(k).onclick = () => { d.close(); f() } }; q('#nw', async () => (await import('./help.js')).news()); q('#ks', help); q('#tr', tour); q('#gl', async () => (await import('./words.js')).glossary()); q('#off', () => prefs('offline')); q('#rp', async () => (await import('./help.js')).report()); q('#cr', credits); d.querySelector('#ins').onclick = () => { install?.prompt(); install = null }; d.querySelector('#cd').onclick = dates
}
export function credits() {
  dialog(`<h2>Credits and sources</h2><p>Precincts, people and votes: Dave\u2019s Redistricting (<a href="https://github.com/dra2020/vtd_data" target="_blank" rel="noopener">vtd_data</a>, CC BY-SA 4.0), with data from VEST, Redistricting Data Hub, Steve Gerontakis with John Mifflin (2008), and Ryne Rohla/Decision Desk HQ (2012). The prepared state files here carry the same license and are never for sale. Votes from 2022 to 2024: this data was obtained from the <a href="https://redistrictingdatahub.org" target="_blank" rel="noopener">Redistricting Data Hub</a>, and its own terms apply. November 2026 votes by precinct: state and county election offices, by way of <a href="https://github.com/openelections" target="_blank" rel="noopener">OpenElections</a>, <a href="https://github.com/MEDSL/2026-elections-official" target="_blank" rel="noopener">MIT Election Data and Science Lab</a> and, for Georgia, North Carolina, Ohio, Tennessee and Virginia, <a href="https://github.com/Tenjin25" target="_blank" rel="noopener">Tenjin25\u2019s precinct maps</a>. They\u2019re fitted to Dave\u2019s precincts, and where no count could be matched, WarPig\u2019s own estimate stands in. Scoring formulas: dra-analytics (MIT).</p><p>President, Senate and governor results, county returns, and the House before 1976: adapted from <a href="https://github.com/zachzc3/politics" target="_blank" rel="noopener">zachzc3/politics</a>, which gathers them from Carlos Algara and Sharif Amlani (CC0), MIT Election Data and Science Lab (CC0), Bernard Tamas (CC0), Mapping Early American Elections (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>), A New Nation Votes and Wikipedia (CC BY-SA 4.0), with third-party totals from Wikipedia. Counties as they once were: Newberry Library, Atlas of Historical County Boundaries. Special elections: <a href="https://github.com/fivethirtyeight/election-results" target="_blank" rel="noopener">FiveThirtyEight</a> (CC BY 4.0) and Early Returns. Members of Congress: <a href="https://github.com/unitedstates/congress-legislators" target="_blank" rel="noopener">congress-legislators</a> (CC0).</p><p>State legislatures from 2000 to 2022: Carl Klarner, State Legislative Election Returns (CC0). 2023 and 2025: state election offices. 2024: MIT Election Data and Science Lab, with gaps filled from Wikipedia (CC BY-SA 4.0). These came by way of <a href="https://github.com/zwolk46/vote" target="_blank" rel="noopener">zwolk46/vote</a> and <a href="https://github.com/903124/Open-Source-Election" target="_blank" rel="noopener">Open-Source-Election</a>. 2026: MIT, OpenElections, Wikipedia, <a href="https://github.com/openstates/people" target="_blank" rel="noopener">Open States</a> (CC0), Push\u2019s copy of the states\u2019 own counts on November 6 (CC0), and for Illinois, <a href="https://github.com/irockwell/Illinois-2026-General-Election" target="_blank" rel="noopener">irockwell\u2019s collection</a>. Their districts: US Census Bureau. Virginia\u2019s House map of 2019 is the court\u2019s, block by block, and North Carolina\u2019s of 2020 follows the text of the law.</p><p>House results from 1976 to 2024: MIT Election Data and Science Lab, with a few slips corrected. 2026: <a href="https://earlyreturns.vikramrai.com" target="_blank" rel="noopener">Early Returns</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>), from Wikipedia\u2019s state pages and state election offices, as of December 23, 2026, checked against the states\u2019 own counts. Past district lines: Jeffrey B. Lewis, Brandon DeVine, Lincoln Pitcher and Kenneth C. Martis, UCLA. Census blocks, population, today\u2019s district lines and state shapes: US Census Bureau. Streets and buildings: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors (ODbL), served by <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> in the <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> format. If it doesn\u2019t answer: main roads from the US Census Bureau. Terrain: <a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">Mapterhorn</a>, US Geological Survey. If it doesn\u2019t answer: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles on AWS</a>, by Tilezen, courtesy of the US Geological Survey. Satellite photos: USGS The National Map. Education and income: US Census Bureau, American Community Survey, 2020 to 2024. Tribal lands: US Census Bureau. Map engine: MapLibre (BSD-3). Type: Cabin, Roboto, a trimmed Bree Serif renamed WarPig Head, and ten more for the map looks (OFL). Pictures on the medals: <a href="https://game-icons.net" target="_blank" rel="noopener">Game-icons.net</a>, by Lorc, Delapouite, Skoll, Sbed and Caro Asercion (CC BY 3.0). Place marks: Maki by Mapbox (public domain). Icons: Lucide (ISC).</p><div class="row"><button data-x>Close</button></div>`)
}
if ('serviceWorker' in navigator && !location.search.includes('nosw')) navigator.serviceWorker.register('sw.js').then(r => {
  const first = !navigator.serviceWorker.controller, ready = w => { if (first || !navigator.serviceWorker.controller) return; const b = $('fresh'); b.hidden = false; b.onclick = () => { const go = () => w.postMessage('go'); b.hidden = true; going = true; navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'still') go() }); navigator.serviceWorker.controller?.postMessage('halt'); setTimeout(go, 3500); setTimeout(() => { going = false; say('The new version takes over the next time you open WarPig') }, 12000) } }
  if (r.waiting) ready(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w) }) })
  let done = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (first || done) return; done = true; location.reload() })
  navigator.serviceWorker.ready.then(q => setTimeout(() => { if (going) return; q.active?.postMessage(saver() ? 'fill' : 'fill more'); if (S.set.whole !== VERSION) setTimeout(() => import('./offline.js').then(m => m.mend()).then(() => { S.set.whole = VERSION; keep() }).catch(() => 0), 15000) }, 4000)); setInterval(() => r.update().catch(() => 0), 36e5 * 6)
}).catch(() => 0)
navigator.storage?.persist?.().catch(() => 0)

// ---- the first time it opens, and a link that carries a private note ----
const pack = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), unpack = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))
// Where each tour starts: the whole country, or the drawing with its panels open
export async function toHome(k) { note(null); chip(''); if (k === 'draw') return draw.ready4tour(); halt(); if (S.draw) await leaveDraw(); S.edit = null; if (S.cmp || S.src === 'mine') { S.cmp = null; leaveMine() } S.st ? await go(null) : await paint() }
export async function toDraw() { if (S.st !== 'VA') await go('VA'); return startDraw() }
const tour = async k => (await import('./tour.js')).tour(k)
const fly = async () => { if (S.draw) await leaveDraw(); if (S.st !== 'VA') await go('VA'); sm.fly(say) }
function welcome(note, trial) {
  if (!trial) { S.set.met = 1; keep() } const d = dialog(`${note ? `<p class="letter">${esc(note)}</p>` : ''}<h2>WarPig</h2><p>Every election for president, the Senate, governor and the House, and state legislatures since 2000, on real terrain. Open a state, tilt its mountains, and draw its districts.</p><div class="row"><button class="go1" data-w="fly">Fly Over Virginia</button><button data-w="draw">Draw Virginia</button><button data-w="tour">Take the Tour</button><button data-x>Look Around</button></div>`)
  d.querySelectorAll('[data-w]').forEach(b => { b.onclick = async () => { d.close(); if (b.dataset.w === 'fly') return fly(); b.dataset.w === 'tour' ? tour('explore') : toDraw() } })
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
  if (h.startsWith('e=') || h.startsWith('r=')) {   // a results map, whole. r= is how older links carried one
    history.replaceState(history.state, '', home()); const m = await box1(), [y, d] = h.slice(2).split('.'), c = h[0] === 'e' ? await m.fromLink(h.slice(2)) : tidyChart({ name: 'Shared results map', k: 'H', y: +y, e: JSON.parse(atob(d.replace(/-/g, '+').replace(/_/g, '/'))) })
    if (!c) throw Error('There\u2019s no map in it.'); if (S.draw) await leaveDraw(); if (S.st) await go(null); S.cmp = null; const same = (await charts.all().catch(() => [])).find(x => x.name === c.name && JSON.stringify(x.e) === JSON.stringify(c.e)); same ? show(same) : await m.keepOne(c); fetchMine(); await paint(); say(`Opened ${c.name}`); return true
  }
  if (h === 'note' || h.startsWith('hi=')) { history.replaceState(history.state, '', home()); h === 'note' ? compose() : letter(unpack(h.slice(3))); return }
  const m = /^([A-Z]{2})(?:-([PSGHUL]))?(?:-(\d{4}))?(?:-vs-([PSGHUL]?)(\d{4}))?(-districts)?(?:@([-\d.,]+))?$/.exec(h); if (!m || m[1] !== 'US' && !STATES[m[1]]) return; const k = m[2] ?? 'H', y = +m[3]
  if (m[3]) { const l = yearsOf(k), own = S.k === k && LEG(k) && elections(m[1], k).findLast(e => e <= nearest(k, S.want)) === y; leaveMine(); S.k = k; S.year = l.includes(y) ? y : nearest(k, y); if (!own) S.want = S.year; const b = m[4] || k, z = +m[5]; S.cmp = z && yearsOf(b).includes(z) && kin(b) === kin(k) && b + z !== k + S.year ? b + z : null } if (m[6]) S.set.national = 'districts'
  if (S.draw) await leaveDraw(); await go(m[1] === 'US' ? null : m[1], undefined, true); if (m[7] && S.st) sm.goTo(m[7]); return true
}
// A long sleep or a crash can take the graphics away from the page. They come back, but the map has lost its colors by then, so the page opens again right where he was
addEventListener('revive', async () => {
  const s = sessionStorage, again = Date.now() - +(s.warpigRevived ?? 0) < 6e4; if (again) return say('The map lost its graphics. Reload the page if its colors are gone', true)
  try { if (S.draw) await (await drawPart()).stored(); keepPlay(); s.warpigRevived = Date.now(); s.warpigBack = JSON.stringify([S.st, S.draw?.id ?? null, S.st ? (await import('./statemap.js')).whereAt().slice(1) : '', S.year]) } catch { /* it opens anyway */ }
  location.reload()
})
async function comeBack() {
  let b = null; try { b = JSON.parse(sessionStorage.warpigBack ?? 'null'); delete sessionStorage.warpigBack } catch { /* private window */ } if (!b?.[0] || !STATES[b[0]] && !MORE[b[0]]) return false
  const m = b[1] && await maps.one(b[1]).catch(() => null); if (yearsOf().includes(b[3])) S.year = b[3]; await go(b[0], undefined, true); if (m) await startDraw({ map: m, kept: true }); if (b[2]) setTimeout(() => sm.goTo(b[2]), 700); return true
}
// What shows first, when no link says otherwise
async function opening() {
  const o = S.set.open; if (location.search.includes('test')) return false; if (o === 'last' && S.drew) return resume().catch(() => false); if (o === 'va' || o === 'new') { await go('VA'); if (o === 'new') startDraw(); return true } return false
}
async function begin() {
  dress(); await ready; await us.setup({ hover, near: st => intend(st, 0), tap: (a, e) => { const { k } = shown(), top = !byDistrict(k) || S.set.national === 'totals'; if (S.edit && (!byDistrict(k) || a[1] !== null)) return edit(a, e); if (e.pointerType === 'mouse' || top && e.pointerType === '') go(a[0]); else hover(a, e, true) } })
  const link = () => openHash().catch(e => { if (e instanceof Told) return true; dialog(`<h2>That link didn\u2019t open</h2><p>${esc(e.message)}</p><div class="row"><button data-x>OK</button></div>`) })
  tick(); const plain = !location.hash, met = S.set.met; if (!await comeBack().catch(() => false) && !await link() && !(plain && await opening())) await paint(); addEventListener('hashchange', link)
  document.body.dataset.ready = 1; takeOver(); setTimeout(() => $('boot')?.remove(), 400); if (location.search.includes('test')) S.seen = VERSION; else if (plain && !met) { S.seen = VERSION; welcome() } else if (S.seen !== VERSION) import('./help.js').then(h => h.news(S.seen)); setTimeout(() => going || import('./backup.js').then(b => b.begin()).catch(() => 0), 3000)
  if (play.secret.length || play.days.length) setTimeout(async () => { if (going) return; const first = !play.see.v; if (first) play.see.v = 2; (await import('./badges.js')).check({ type: 'open' }, first); keepPlay() }, 2500)   // the first time in 2.0, what his old medals already earn is added without a parade
  addEventListener('flown', async () => (await import('./badges.js')).check({ type: 'fly' })); addEventListener('peak', async () => (await import('./badges.js')).check({ type: 'peak' }))
  setTimeout(() => calm().then(async () => { const m = S.drew && await maps.one(S.drew.id).catch(() => null); m ? await readyFor(m.st, m) : await standBy('VA'); if (!S.st && !going) await drawPart().catch(() => 0); others() }), 350)
  if ('launchQueue' in window) launchQueue.setConsumer(async p => { if (p.files?.length) openFile(await p.files[0].getFile()) })
}
begin()   // not awaited here, because the drawing part loads this file too
if (location.search.includes('test')) window.wp = { S, go, races, seats, year, kind, startDraw, shown, against, lookAt, paint, story, get sm() { return sm }, get draw() { return draw } }

