// The campaign on screen: the country as a puzzle, and each state's twelve pieces, in flat colors like every other map here. The rules are in road.js.
import { STATES, load, play, today } from './model.js'
import { $, esc, dialog, say } from './ui.js'
import { STANDARD, ART, list, few } from './course.js'
import { ALL, NEAR, VOTES, WIN, pieces, count, metal, won, worth, carried, whole, votes, capital, reached, passes, fly, inState, passed } from './road.js'
import { LOOKS, toward, open as opened } from './looks.js'
import { places } from './national.js'
export const METAL = ['No medal', 'Bronze', 'Silver', 'Gold', 'Diamond'], LOCK = '<svg viewBox="0 0 24 24" class="lk" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z"/></svg>'
const SMALL = ['NH', 'VT', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD'], many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`
// What a state is to him now: 0 locked, 1 open, 2 won, 3 whole
export const standing = st => !reached(st) ? 0 : metal(st) ? 3 : won(st) ? 2 : 1
export const doors = st => NEAR[st].filter(s => reached(s)), why = st => { const l = doors(st); return `Win ${l.length ? list(l.slice(0, 4).map(s => STATES[s])).replace(' and ', ' or ') : `a state next to it`} to open ${STATES[st]}` }

// ---- the pieces ----
let P = null, A = null
export const pictures = async () => { [P, A] = await Promise.all([load('data/puzzle.json'), load('js/art.json')]); return P }
// A state he can play shows its twelve pieces, and the ones he has won are colored in. Any other state is one plain color, so there's nothing to cut up
function nation(host) {
  host.querySelector('.bits').innerHTML = ALL.filter(s => [1, 2].includes(standing(s))).map(s => { const by = new Map(); pieces(s).forEach((m, i) => by.set(m, (by.get(m) ?? '') + P[s].n[i])); return `<g class="${SMALL.includes(s) ? 'tiny' : ''}">${[...by].map(([m, d]) => `<path class="k${m}" d="${d}"/>`).join('')}</g>` }).join('')
}
const calm = matchMedia('(prefers-reduced-motion:reduce)'), icon = (i, on, [cx, cy, q]) => { const a = on ? A[ART[STANDARD[i].id]] : A.padlock, s = q * 1.78 / 512 * (on ? 1 : .62); return `<path class="ic" transform="translate(${cx} ${cy}) scale(${+s.toFixed(4)}) translate(-256 -256)" d="${a}"/>` }
function board(host, go) {   // one state, piece by piece. Whole, it's a single color with nothing between the pieces
  const st = host.dataset.st, v = P[st], op = inState(st), got = pieces(st), m = metal(st), pad = 12, room = host.parentElement.clientWidth || 500, k = Math.min((room - pad * 2) / v.w, ((+host.dataset.tall || 380) - pad * 2) / v.h), w = v.w * k + pad * 2, h = v.h * k + pad * 2, svg = host.querySelector('svg'); host.style.width = `${Math.round(w)}px`; host.style.height = `${Math.round(h)}px`; svg.setAttribute('viewBox', [-pad, -pad, w, h].map(x => +(x / k).toFixed(2)).join(' ')); host.classList.toggle('whole', m > 0); host.dataset.k = m
  if (svg.childElementCount) return; svg.innerHTML = `<g class="rim" aria-hidden="true">${v.p.map(d => `<path d="${d}"/>`).join('')}</g>${v.p.map((d, i) => `<g class="bit k${got[i]} ${op[i] ? 'op' : 's0'}" data-i="${i}" ${go ? 'tabindex="0" role="button"' : 'role="img"'} aria-label="${esc(STANDARD[i].name)}: ${got[i] ? METAL[got[i]] : op[i] ? 'open' : 'locked'}"><path d="${d}"/>${icon(i, op[i] || got[i], v.at[i])}</g>`).join('')}<path class="on" hidden/>`
}
const point = (host, i) => { const on = host.querySelector('.on'); if (!on) return; on.toggleAttribute('hidden', i === null); if (i !== null) on.setAttribute('d', P[host.dataset.st].p[i]) }   // a white line around the piece under the pointer, like the one on the other maps
// Lifts one piece out and sets it in its place
export async function snap(host, i) {
  const g = host.querySelector(`.bit[data-i="${i}"]`); if (!g || calm.matches) return; const whole = host.classList.contains('whole'); host.classList.remove('whole'); g.parentNode.insertBefore(g, host.querySelector('.on')); g.classList.add('fly'); const [, , w, h] = host.querySelector('svg').getAttribute('viewBox').split(' '), at = (x, y, more) => `translate(${w * x}px,${h * y}px) ${more}`
  await g.animate([{ transform: at(.18, -.46, 'rotate(-24deg) scale(2.1)'), opacity: 0 }, { transform: at(.07, -.15, 'rotate(-9deg) scale(1.45)'), opacity: 1, offset: .45 }, { transform: at(0, 0, 'rotate(0deg) scale(1)'), opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.5,.05,.25,1)', delay: 260, fill: 'backwards' }).finished.catch(() => 0); g.classList.remove('fly'); if (whole) host.classList.add('whole')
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
  const n = votes(), pl = places(), t = ALL.map(s => { const v = standing(s), [x, y] = pl[s].at, c = SMALL.includes(s); return c ? '' : v ? `<text class="s${v} k${v === 3 ? metal(s) : 0}" x="${x}" y="${y - 4}">${s}<tspan x="${x}" dy="13">${VOTES[s]}</tspan></text>` : `<g class="s0" transform="translate(${x - 6} ${y - 7}) scale(.5)">${LOCK.replace(/<svg[^>]*>|<\/svg>/g, '')}</g>` }).join('')
  const pills = SMALL.map((s, i) => { const v = standing(s), y = 238 + i * 30; return `<g class="pill s${v} k${v === 3 ? metal(s) : 0}" data-s="${s}"><rect x="913" y="${y}" width="60" height="26" rx="5"/><text x="${v ? 929 : 943}" y="${y + 14}">${s}</text>${v ? `<text class="ev" x="957" y="${y + 14}">${VOTES[s]}</text>` : ''}</g>` }).join('')
  return `<div class="camp">${bar(n)}<div class="cols"><div class="mapbox"><div class="plate us"><svg viewBox="0 0 975 610" role="group" aria-label="The campaign map">${ALL.map(s => `<path data-s="${s}" class="hit s${standing(s)} k${metal(s)}" tabindex="0" role="button" aria-label="${esc(tag(s))}" d="${pl[s].d}"/>`).join('')}<g class="bits" transform="scale(.1)" aria-hidden="true"></g><g class="rims" aria-hidden="true">${['s1', 's2 under', 's2'].flatMap(c => ALL.filter(s => standing(s) === +c[1]).map(s => `<path class="${c}${SMALL.includes(s) ? ' tiny' : ''}" d="${pl[s].d}"/>`)).join('')}<path class="on" hidden/></g><g class="tags" aria-hidden="true">${t}</g>${pills}</svg></div><div class="tip" hidden></div><p class="keyline">${[['s0', 'Locked'], ['s1', 'Open'], ['s2', 'Won'], ['m1', 'Bronze'], ['m2', 'Silver'], ['m3', 'Gold'], ...(Object.values(play.c).some(c => c.m >= 3) ? [['m4', 'Diamond']] : [])].map(([k, t]) => `<span><i class="${k}"></i>${t}</span>`).join('')}<span class="dim">${capital() ? 'Washington, D.C. adds 3' : 'Washington, D.C. comes with Virginia and Maryland'}</span></p></div><div class="ccs">${cards()}</div></div></div>`
}
// Puts the pieces on the map, and the taps. go: what to do with an open state
export async function mount(box, go) {
  const host = box.querySelector('.plate.us'); if (!host) return; const side = host.parentElement; if (side.scrollWidth > side.clientWidth) side.scrollLeft = host.clientWidth * .52; const tip = box.querySelector('.tip'), on = host.querySelector('.rims .on'), near = st => { on.toggleAttribute('hidden', !st); if (st) on.setAttribute('d', host.querySelector(`.hit[data-s=${st}]`).getAttribute('d')) }
  const of = e => e.target.closest?.('[data-s]')?.dataset.s, over = e => { const s = of(e); if (host.dataset.on !== (s ?? '')) { host.dataset.on = s ?? ''; near(s) } tip.hidden = !s; if (!s) return; tip.innerHTML = `<b>${STATES[s]} · ${VOTES[s]}</b><span>${esc(short(s))}</span>`; const r = host.getBoundingClientRect(), x = (e.clientX ?? r.x) - r.x, y = (e.clientY ?? r.y) - r.y; tip.style.transform = `translate(${Math.max(4, Math.min(r.width - 230, x + 14))}px,${y > r.height - 90 ? y - 70 : y + 18}px)` }
  host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') over(e) }); host.addEventListener('pointerleave', () => { tip.hidden = true; host.dataset.on = ''; near() }); const pick = s => reached(s) ? go(s) : ask(s, go)
  host.addEventListener('click', e => { const s = of(e); if (s) pick(s) }); host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && of(e)) { e.preventDefault(); pick(of(e)) } }); host.addEventListener('focusin', e => near(of(e))); host.addEventListener('focusout', () => near())
  if (await pictures().catch(() => 0) && host.isConnected) nation(host)
}
// A locked state: how to open it, and the pass that skips the line
export function ask(st, go) {
  const n = passes(), d = dialog(`<h2>${STATES[st]} is locked</h2><p>${esc(why(st))}.${n ? ' Or use a free pass and start there now.' : ' Every fifth state you win earns a free pass, which opens any state you like.'}</p><div class="row">${n ? `<button class="go1" data-fly>Use a Free Pass</button>` : ''}<button data-x ${n ? '' : 'class="go1" autofocus'}>${n ? 'Not Now' : 'OK'}</button></div>${n ? `<p class="dim">You have ${many(n, 'pass', 'passes')}.</p>` : ''}`), b = d.querySelector('[data-fly]')
  if (b) b.onclick = () => { d.close(); if (fly(st)) { dispatchEvent(new CustomEvent('flew', { detail: st })); say(`${STATES[st]} is open`); go(st) } }
}
// A state's own puzzle, for the States tab and the medal card
export const puzzle = (st, o = {}) => `<div class="plate st" data-st="${st}"${o.tall ? ` data-tall="${o.tall}"` : ''}><svg role="group" aria-label="The twelve pieces of ${STATES[st]}"></svg></div>`
export async function mountState(box, go) {
  const host = box.querySelector('.plate.st'); if (!host) return; if (!await pictures().catch(() => 0)) { host.innerHTML = '<p class="dim">The puzzle needs the internet the first time.</p>'; return } if (!host.isConnected) return; const st = host.dataset.st; board(host, go); if (!go) return
  const light = i => { point(host, i); for (const c of box.querySelectorAll('.ch.on')) c.classList.remove('on'); if (i !== null) box.querySelector(`[data-c="${st}.${STANDARD[i].id}"]`)?.classList.add('on') }, of = e => { const p = e.target.closest?.('[data-i]'); return p ? +p.dataset.i : null }
  host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') light(of(e)) }); host.addEventListener('pointerleave', () => light(null)); host.addEventListener('focusin', e => light(of(e))); host.addEventListener('focusout', () => light(null)); host.addEventListener('click', e => { const i = of(e); if (i !== null) go(`${st}.${STANDARD[i].id}`) }); host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && of(e) !== null) { e.preventDefault(); go(`${st}.${STANDARD[of(e)].id}`) } })
  for (const c of box.querySelectorAll('.ch[data-c]')) { const i = STANDARD.findIndex(d => c.dataset.c === `${st}.${d.id}`); if (i < 0) continue; const on = () => point(host, i), off = () => point(host, null); c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off); c.addEventListener('focus', on); c.addEventListener('blur', off) }
  let w = host.parentElement.clientWidth; new ResizeObserver((_, q) => { if (!host.isConnected) return q.disconnect(); const n = host.parentElement.clientWidth; if (Math.abs(n - w) > 2) { w = n; board(host) } }).observe(host.parentElement)
}
