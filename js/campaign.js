// The campaign on screen: the country as a puzzle, and each state's twelve pieces. The rules are in road.js and the metal in plate.js.
import { STATES, load, play, today } from './model.js'
import { $, esc, dialog, say } from './ui.js'
import { STANDARD, ART, list, few } from './course.js'
import { ALL, NEAR, VOTES, WIN, pieces, count, metal, won, worth, carried, whole, votes, capital, reached, passes, fly, inState, passed } from './road.js'
import { LOOKS, toward, open as opened } from './looks.js'
import { press, tint } from './plate.js'
import { places } from './national.js'
export const METAL = ['No medal', 'Bronze', 'Silver', 'Gold', 'Diamond'], LOCK = '<svg viewBox="0 0 24 24" class="lk" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z"/></svg>'
const calm = matchMedia('(prefers-reduced-motion:reduce)'), SMALL = ['NH', 'VT', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD'], many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`
// What a state is to him now: 0 locked, 1 open, 2 won, 3 whole
export const standing = st => !reached(st) ? 0 : metal(st) ? 3 : won(st) ? 2 : 1
export const doors = st => NEAR[st].filter(s => reached(s)), why = st => { const l = doors(st); return `Win ${l.length ? list(l.slice(0, 4).map(s => STATES[s])).replace(' and ', ' or ') : `a state next to it`} to open ${STATES[st]}` }

// ---- the metal, one canvas for the country and one for a state ----
let P = null, A = null; const boards = {}
export const pictures = async () => { [P, A] = await Promise.all([load('data/puzzle.json'), load('js/art.json')]); return P }
function sheet(id) { const b = boards[id] ??= { id, c: document.createElement('canvas'), pic: document.createElement('canvas'), art: document.createElement('canvas'), key: '' }; if (b.p?.lost()) { b.c = document.createElement('canvas'); b.p = null; b.key = '' } if (!b.p) { b.p = press(b.c); b.c.addEventListener('webglcontextlost', () => setTimeout(() => dispatchEvent(new Event('played')), 1500), { once: true }) } return b }
const star = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; x.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a)) } x.closePath(); x.fill() }
const mid = d => { const m = /^M(-?\d+) (-?\d+)/.exec(d); let x = +m[1], y = +m[2], a = x, b = y, c = x, e = y; for (const t of d.slice(m[0].length).matchAll(/([lzM])?\s*(-?\d+)\s*(-?\d+)/g)) { if (t[1] === 'M') { x = +t[2]; y = +t[3] } else { x += +t[2]; y += +t[3] } a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); e = Math.max(e, y) } return [(a + c) / 20, (b + e) / 20] }
const settle = (b, host, w, h) => { const r = Math.min(2, devicePixelRatio || 1, Math.sqrt(2.4e6 / (w * h))), W = Math.round(w * r), H = Math.round(h * r), key = [host.dataset.st ?? '', W, H].join(), fresh = b.key !== key; if (fresh) { b.key = key; for (const x of [b.pic, b.art]) { x.width = W; x.height = H } } b.c.style.width = `${w}px`; b.c.style.height = `${h}px`; return [fresh, W, H, W / w] }
// Turns the light with the pointer, and lets a glint run across when something has changed
function alive(b, host) {
  b.stop?.(); let id = 0, t0 = performance.now(), sun = [0, 0], want = [0, 0], sweep = calm.matches ? 9 : -.3, until = calm.matches ? 0 : t0 + 5200
  const step = t => { if (!host.isConnected) return b.stop(); sun = sun.map((v, i) => v + (want[i] - v) * .14); const dt = (t - t0) / 1000; sweep = sweep > 2 ? 9 : -.3 + dt * 1.15; b.p.light({ sun, sweep, time: dt }); const go = Math.abs(want[0] - sun[0]) + Math.abs(want[1] - sun[1]) > .004 || t < until || b.busy; id = go ? requestAnimationFrame(step) : 0 }
  const wake = () => { if (!id) id = requestAnimationFrame(step) }, move = e => { if (calm.matches) return; const r = host.getBoundingClientRect(); want = [((e.clientX - r.x) / r.width - .5) * 1.3, ((e.clientY - r.y) / r.height - .5) * 1.1]; wake() }
  host.addEventListener('pointermove', move, { passive: true }); b.wake = wake; b.stop = () => { cancelAnimationFrame(id); id = 0; host.removeEventListener('pointermove', move); b.stop = null }; b.again = () => { t0 = performance.now(); sweep = -.3; until = t0 + 1800; wake() }; wake()
}
function nation(host) {
  const w = host.clientWidth, h = Math.round(w * 610 / 975); if (!w) return; const b = sheet('us'); if (!b.p) return host.classList.add('flat'); const [fresh, W, H, r] = settle(b, host, w, h), k = W / 975, state = new Uint8Array(51 * 16), x = b.art.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(k, 0, 0, k, 0, 0)
  if (fresh) { const y = b.pic.getContext('2d'); y.setTransform(k / 10, 0, 0, k / 10, 0, 0); ALL.forEach((s, j) => P[s].n.forEach((d, i) => { y.fillStyle = tint(j + 1, i + 1); y.fill(new Path2D(d)) })) }
  ALL.forEach((s, j) => { const v = standing(s), m = metal(s); state[(j + 1) * 16] = v; pieces(s).forEach((q, i) => { state[(j + 1) * 16 + 1 + i] = v === 3 ? m : q }); if (v === 3) star(x, ...mid(P[s].n[0]), SMALL.includes(s) ? 3.6 : 8) })
  b.p.size(W, H, r); b.p.lay(b.pic, b.art, state, { big: Math.max(1.6, w / 370), seam: Math.max(.8, w / 750), dome: 2.6 }); b.p.light({ edge: Math.max(.9, w / 800), over: 0, over2: 0, fresh: null }); host.prepend(b.c); alive(b, host)
}
export function stateBoard(host, { fresh = null, without = null } = {}) {
  const st = host.dataset.st, v = P[st], pad = 12, room = host.parentElement.clientWidth || 500, tall = +host.dataset.tall || 380, k0 = Math.min((room - pad * 2) / v.w, (tall - pad * 2) / v.h), w = Math.round(v.w * k0 + pad * 2), h = Math.round(v.h * k0 + pad * 2); host.style.width = `${w}px`; host.style.height = `${h}px`
  const svg = host.querySelector('svg'); svg?.setAttribute('viewBox', `${-pad / k0} ${-pad / k0} ${w / k0} ${h / k0}`); const b = sheet(host.dataset.board ?? 'st'); if (!b.p) return host.classList.add('flat')
  const [, W, H, r] = settle(b, host, w, h), y = b.pic.getContext('2d'), x = b.art.getContext('2d'); for (const c of [x, y]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(k0 * r, 0, 0, k0 * r, pad * r, pad * r) }
  const got = pieces(st), op = inState(st), m = metal(st), all = m > 0 && without === null, state = new Uint8Array(32); state[16] = !reached(st) ? 0 : all ? 3 : 2
  v.p.forEach((d, i) => { y.fillStyle = tint(1, i + 1); y.fill(new Path2D(d)); state[17 + i] = i === without ? 0 : all ? m : got[i]; const [cx, cy, q] = v.at[i], s = q * 1.78 / 512, a = op[i] || got[i] ? A[ART[STANDARD[i].id]] : A.padlock; x.save(); x.translate(cx, cy); x.scale(s * (a === A.padlock ? .62 : 1), s * (a === A.padlock ? .62 : 1)); x.translate(-256, -256); x.fill(new Path2D(a)); x.restore() })
  b.p.size(W, H, r); b.p.lay(b.pic, b.art, state, { big: 6.5, seam: 3.6, dome: Math.max(2.4, k0 * 5.6) }); b.p.light({ edge: 0, over: 0, over2: 0, fresh: fresh === null ? null : [1, fresh + 1] }); host.prepend(b.c); alive(b, host); return b
}
// Lifts one piece out of a finished puzzle and sets it in its place
export async function snap(host, i) {
  if (!P) return; const st = host.dataset.st, v = P[st]; stateBoard(host); const b = boards[host.dataset.board ?? 'st']; if (!b?.p || calm.matches) return; b.p.light({ sweep: 9, time: 0 }); const c = document.createElement('canvas'), x = c.getContext('2d'), W = b.c.width, H = b.c.height, m = new DOMMatrix(b.pic.getContext('2d').getTransform()); c.width = W; c.height = H; x.setTransform(m); x.clip(new Path2D(v.p[i])); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(b.c, 0, 0)
  const [ax, ay] = v.at[i], o = m.transformPoint({ x: ax, y: ay }); c.className = 'snap'; c.style.transformOrigin = `${o.x / W * 100}% ${o.y / H * 100}%`; stateBoard(host, { without: i }); b.p.light({ sweep: 9 }); host.append(c); await c.animate([{ transform: 'translate(18%,-46%) rotate(-24deg) scale(2.1)', opacity: 0 }, { transform: 'translate(7%,-15%) rotate(-9deg) scale(1.45)', opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.5,.05,.25,1)', delay: 260, fill: 'both' }).finished.catch(() => 0)
  if (host.isConnected) { c.remove(); stateBoard(host, { fresh: i }); b.busy = 1; setTimeout(() => { b.busy = 0; b.p.light({ fresh: null }) }, 2200) }
}

// ---- the screen ----
const TICKS = [[71, 'Adams 1796'], [180, 'Lincoln 1860'], [303, 'Kennedy 1960'], [365, 'Obama 2008'], [435, 'Wilson 1912'], [525, 'Reagan 1984']]
const bar = n => { const p = passed(n); return `<div class="evs"><div class="have1"><b>${n}</b><small>electoral ${n === 1 ? 'vote' : 'votes'}</small></div><div class="evb" role="img" aria-label="${n} of 538 electoral votes. 270 wins${p ? `. More than ${esc(p.who)} won in ${p.y}` : ''}"><i style="width:${n / 538 * 100}%"></i><u style="left:${270 / 538 * 100}%"><b>270</b></u>${TICKS.map(([v, t]) => `<s class="${n > v ? 'by' : ''}" style="left:${v / 538 * 100}%"><em>${t}</em></s>`).join('')}</div><div class="want"><b>${n >= 270 ? 538 : 270}</b><small>${n >= 538 ? 'every one' : n >= 270 ? 'to win them all' : 'to win'}</small></div></div>` }
const card = (small, big, text, more = '') => `<section class="cc"><small>${small}</small><h3>${big}</h3>${text ? `<p>${text}</p>` : ''}${more}</section>`
export const nextLook = () => LOOKS.filter(l => l.how && !opened(l)).map(l => { const [a, b, t] = toward(l); return { l, a, b, t, left: 1 - a / b } }).sort((x, y) => (y.l.how.ev || y.l.how.states ? 1 : 0) - (x.l.how.ev || x.l.how.states ? 1 : 0) || (x.b - x.a) - (y.b - y.a) || x.left - y.left)
function cards() {
  const n = votes(), last = Object.entries(play.won ?? {}).filter(([s]) => won(s)).sort((a, b) => b[1] - a[1])[0]?.[0], o = [], near = ALL.filter(s => reached(s) && !won(s)).sort((a, b) => count(b) - count(a) || VOTES[b] - VOTES[a])[0], soon = nextLook()[0], free = passes()
  if (last) { const l = NEAR[last].filter(s => !won(s) && reached(s)); o.push(card('Just called', `${STATES[last]} <em>won</em>`, `${VOTES[last] === 1 ? 'Its vote is' : `Its ${worth(last)} votes are`} in${l.length ? `, and ${esc(list(l.map(s => STATES[s])))} ${l.length === 1 ? 'is' : 'are'} open` : ''}.`)) }
  else o.push(card('Start here', 'Virginia', `It’s cut into twelve pieces, one for each challenge. Any four of them win its 13 electoral votes and open the states next door.`, '<div class="row"><button class="go1" data-st="VA">Go to Virginia</button></div>'))
  if (last && near) { const c = count(near), left = WIN - c; o.push(card(c ? 'Closest to a win' : 'Up next', `${STATES[near]} · <em>${VOTES[near]}</em>`, `${c} of ${WIN} pieces. ${left === 1 ? 'One more wins it.' : `${few(left)[0].toUpperCase()}${few(left).slice(1)} more win it.`}`, `<div class="row"><button data-st="${near}">Go There</button></div>`)) }
  o.push(card('Free passes', `<em>${free}</em> to use`, free ? 'A pass opens any locked state, wherever it is. Tap one on the map.' : `Every fifth state you win earns one. ${few(5 - carried().length % 5)[0].toUpperCase()}${few(5 - carried().length % 5).slice(1)} more to go.`))
  if (soon) o.push(card('Next map look', esc(soon.l.name), `${esc(soon.t)}. ${soon.l.how.ev ? `${soon.b - soon.a} to go.` : soon.b > 1 ? `${soon.a} of ${soon.b}.` : ''}`, `<span class="pro"><i style="width:${soon.a / soon.b * 100}%"></i></span><div class="row"><button data-tab="looks">See the Looks</button></div>`))
  else o.push(card('Map looks', 'All of them', 'Every look is yours.'))
  return o.join('')
}
const short = st => { const v = standing(st), c = count(st), m = metal(st); return v === 0 ? `Locked. ${why(st)}.` : v === 3 ? `All twelve pieces, ${METAL[m].toLowerCase()} or better` : v === 2 ? `Won, with ${c} of 12 pieces` : `${c} of ${WIN} pieces to win it` }
const tag = st => `${STATES[st]}, ${many(VOTES[st], 'electoral vote')}. ${short(st)}`
export function view() {
  const n = votes(), pl = places(), t = ALL.map(s => { const v = standing(s), [x, y] = pl[s].at, c = SMALL.includes(s); return c ? '' : v ? `<text class="s${v}" x="${x}" y="${y - 3}">${s}<tspan x="${x}" dy="13">${VOTES[s]}</tspan></text>` : `<g class="s0" transform="translate(${x - 6} ${y - 7}) scale(.5)">${LOCK.replace(/<svg[^>]*>|<\/svg>/g, '')}</g>` }).join('')
  const pills = SMALL.map((s, i) => { const v = standing(s), y = 238 + i * 30; return `<g class="pill s${v}" data-s="${s}"><rect x="913" y="${y}" width="60" height="26" rx="5"/><text x="${v ? 929 : 943}" y="${y + 14}">${s}</text>${v ? `<text class="ev" x="957" y="${y + 14}">${VOTES[s]}</text>` : ''}</g>` }).join('')
  return `<div class="camp">${bar(n)}<div class="cols"><div class="mapbox"><div class="plate us"><svg viewBox="0 0 975 610" role="group" aria-label="The campaign map">${ALL.map(s => `<path data-s="${s}" class="hit s${standing(s)} k${metal(s)}" tabindex="0" role="button" aria-label="${esc(tag(s))}" d="${pl[s].d}"/>`).join('')}<g class="tags" aria-hidden="true">${t}</g>${pills}</svg></div><div class="tip" hidden></div><p class="keyline">${[['s0', 'Locked'], ['s1', 'Open'], ['m1', 'Bronze'], ['m2', 'Silver'], ['m3', 'Gold'], ...(Object.values(play.c).some(c => c.m >= 3) ? [['m4', 'Diamond']] : [])].map(([k, t]) => `<span><i class="${k}"></i>${t}</span>`).join('')}<span class="dim">${capital() ? 'Washington, D.C. adds 3' : 'Washington, D.C. comes with Virginia and Maryland'}</span></p></div><div class="ccs">${cards()}</div></div></div>`
}
// Puts the metal under the map and the taps on it. go: what to do with an open state
export async function mount(box, go) {
  const host = box.querySelector('.plate.us'); if (!host) return; const side = host.parentElement; if (side.scrollWidth > side.clientWidth) side.scrollLeft = host.clientWidth * .52; const there = await pictures().catch(() => 0); if (!host.isConnected) return; there ? nation(host) : host.classList.add('flat'); const tip = box.querySelector('.tip'), b = boards.us, near = st => { b?.p?.light({ over: st ? ALL.indexOf(st) + 1 : 0 }) }
  const of = e => e.target.closest?.('[data-s]')?.dataset.s, over = e => { const s = of(e); if (host.dataset.on !== (s ?? '')) { host.dataset.on = s ?? ''; near(s) } tip.hidden = !s; if (!s) return; tip.innerHTML = `<b>${STATES[s]} · ${VOTES[s]}</b><span>${esc(short(s))}</span>`; const r = host.getBoundingClientRect(), x = (e.clientX ?? r.x) - r.x, y = (e.clientY ?? r.y) - r.y; tip.style.transform = `translate(${Math.max(4, Math.min(r.width - 230, x + 14))}px,${y > r.height - 90 ? y - 70 : y + 18}px)` }
  host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') over(e) }); host.addEventListener('pointerleave', () => { tip.hidden = true; host.dataset.on = ''; near() }); const pick = s => reached(s) ? go(s) : ask(s, go)
  host.addEventListener('click', e => { const s = of(e); if (s) pick(s) }); host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && of(e)) { e.preventDefault(); pick(of(e)) } }); host.addEventListener('focusin', e => near(of(e)))
  let w = host.clientWidth; new ResizeObserver((_, o) => { if (!host.isConnected) return o.disconnect(); if (Math.abs(host.clientWidth - w) > 2) { w = host.clientWidth; nation(host) } }).observe(host)
}
// A locked state: how to open it, and the pass that skips the line
export function ask(st, go) {
  const n = passes(), d = dialog(`<h2>${STATES[st]} is locked</h2><p>${esc(why(st))}.${n ? ' Or use a free pass and start there now.' : ' Every fifth state you win earns a free pass, which opens any state you like.'}</p><div class="row">${n ? `<button class="go1" data-fly>Use a Free Pass</button>` : ''}<button data-x ${n ? '' : 'class="go1" autofocus'}>${n ? 'Not Now' : 'OK'}</button></div>${n ? `<p class="dim">You have ${many(n, 'pass', 'passes')}.</p>` : ''}`), b = d.querySelector('[data-fly]')
  if (b) b.onclick = () => { d.close(); if (fly(st)) { dispatchEvent(new CustomEvent('flew', { detail: st })); say(`${STATES[st]} is open`); go(st) } }
}
// A state's own puzzle, for the States tab and the medal card
export const puzzle = (st, o = {}) => `<div class="plate st" data-st="${st}"${o.tall ? ` data-tall="${o.tall}"` : ''}${o.board ? ` data-board="${o.board}"` : ''}><svg role="group" aria-label="The twelve pieces of ${STATES[st]}"></svg></div>`
export async function mountState(box, go, o = {}) {
  const host = box.querySelector('.plate.st'); if (!host) return; if (!await pictures().catch(() => 0)) { host.innerHTML = '<p class="dim">The puzzle needs the internet the first time.</p>'; return } if (!host.isConnected) return; const st = host.dataset.st, v = P[st], op = inState(st), got = pieces(st), svg = host.querySelector('svg')
  svg.innerHTML = v.p.map((d, i) => `<path class="hit k${got[i]} ${op[i] ? 'op' : 's0'}" data-i="${i}" ${go ? 'tabindex="0" role="button"' : ''} aria-label="${esc(STANDARD[i].name)}: ${got[i] ? METAL[got[i]] : op[i] ? 'open' : 'locked'}" d="${d}"/>`).join(''); stateBoard(host, o); const b = boards[host.dataset.board ?? 'st']; if (!go) return
  const light = i => { b?.p?.light({ over: i === null ? 0 : 1, over2: i === null ? 0 : i + 1 }); for (const c of box.querySelectorAll('.ch.on')) c.classList.remove('on'); if (i !== null) box.querySelector(`[data-c="${st}.${STANDARD[i].id}"]`)?.classList.add('on') }, of = e => { const p = e.target.closest?.('[data-i]'); return p ? +p.dataset.i : null }
  host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') light(of(e)) }); host.addEventListener('pointerleave', () => light(null)); host.addEventListener('focusin', e => light(of(e))); host.addEventListener('focusout', () => light(null)); host.addEventListener('click', e => { const i = of(e); if (i !== null) go(`${st}.${STANDARD[i].id}`) }); host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && of(e) !== null) { e.preventDefault(); go(`${st}.${STANDARD[of(e)].id}`) } })
  for (const c of box.querySelectorAll('.ch[data-c]')) { const i = STANDARD.findIndex(d => c.dataset.c === `${st}.${d.id}`); if (i < 0) continue; const on = () => b?.p?.light({ over: 1, over2: i + 1 }), off = () => b?.p?.light({ over: 0, over2: 0 }); c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off); c.addEventListener('focus', on); c.addEventListener('blur', off) }
  let w = host.parentElement.clientWidth; new ResizeObserver((_, q) => { if (!host.isConnected) return q.disconnect(); const n = host.parentElement.clientWidth; if (Math.abs(n - w) > 2) { w = n; stateBoard(host) } }).observe(host.parentElement)
}
