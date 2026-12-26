// The Challenges screen: the campaign, today's challenge, every state, the packs, achievements and looks.
import { S, STATES, maps, play, keepPlay, today, mapId } from './model.js'
import { $, esc, dialog, say } from './ui.js'
import { STANDARD, PACKS, list, few } from './course.js'
import { find, levels, start, picture, card, daily, rec, strokes, clockText, words, uses, base, paintWith, rungs, bright, NAME } from './play.js'
import { ALL, EVERY, WIN, VOTES, PACK_AT, count, metal, won, votes, reached, passes, shut, packOpen, packCount, ribbon, ribbons } from './road.js'
import { view as campaign, mount, mountState, puzzle, standing, ask, why, nextLook, snap, LOCK } from './campaign.js'
import { GROUPS, tile, level, total, detail, nearest, listed, check } from './badges.js'
import { LOOKS, LOOK, open as opened, wear, toward } from './looks.js'
import { TWISTS, RIBBON } from './twists.js'
import { coinHTML } from './mint.js'
import { SEATS, BLEND } from './goals.js'

let tab = 'campaign', st = 'VA', from = null, kind = ''
const box = $('play'), Cap = t => t[0].toUpperCase() + t.slice(1), many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`
export async function open(t, key) { await levels(); if (typeof t === 'string') tab = t; if (key && /^[A-Z]{2}\./.test(key)) st = key.slice(0, 2); else if (S.st && !key && STATES[S.st]) st = S.st; from = document.activeElement; box.hidden = false; show(); if (key) box.querySelector(`[data-c="${key}"]`)?.scrollIntoView({ block: 'center' }) }
export function shutScreen() { if (box.hidden) return false; box.hidden = true; box.textContent = ''; from?.focus?.(); return true }
const dots = m => `<span class="dots" aria-hidden="true">${Array.from({ length: bright() ? 4 : 3 }, (_, i) => `<i class="d${i + 1} ${m > i ? 'm' + (i + 1) : ''}"></i>`).join('')}</span>`
const row = (key, where) => {
  const c = find(key); if (!c) return ''; const r = rec(key), w = play.now[key], k = r.m, no = key === daily() ? '' : shut(key), at = where ? `${STATES[c.st]} · ` : ''
  return `<button class="ch k${k}${no ? ' no' : ''}" data-c="${key}">${coinHTML(k, 50, no ? 'padlock' : c.art, no ? { z: .8 } : {})}<span><b>${esc(c.name)}</b><small>${no ? esc(no) : k ? `${at}${NAME[k]}${r.t[k] !== undefined ? ` in ${clockText(r.t[k])}, ${strokes(r.s[k])}` : ''}` : w?.s ? `${at}Started, ${strokes(w.s)}` : esc(c.std ? where ? STATES[c.st] : 'Ready to play' : STATES[c.st])}</small></span>${no ? '' : dots(k)}</button>`
}
const sums = () => { const n = [1, 2, 3, 4].map(k => Object.values(play.c).filter(c => c.m === k).length); return n.map((x, i) => x || i < 3 ? `<span>${coinHTML(x ? i + 1 : 0, 44, ['round-star', 'round-star', 'crown-coin', 'cut-diamond'][i])}<b>${x}</b> ${NAME[i + 1].toLowerCase()}</span>` : '').join('') }
// A service ribbon: stripes of its own, with a star in the metal he has reached
export const band = (p, k = ribbon(p), big = '') => { const c = p.ribbon ?? RIBBON[p.id], n = c.length; return `<i class="rib ${big} ${k ? 'on rk' + k : ''}" style="--w:linear-gradient(90deg,${c.map((v, i) => `${v} ${(i / n * 100).toFixed(1)}% ${((i + 1) / n * 100).toFixed(1)}%`).join(',')})" title="${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true">${k === 4 ? '<path d="M5 6h14l4 5-11 11L1 11z"/>' : '<path d="m12 1.500 3.200 7 7.600.8-5.700 5.100 1.600 7.500L12 18.100l-6.700 3.800 1.600-7.500L1.200 9.300l7.600-.8z"/>'}</svg></i>` }
const VIEW = {
  campaign,
  today() {
    const d = today(), key = daily(d), c = find(key), done = play.daily[d], run = streak(), l = Object.entries(play.now).filter(([k, w]) => w.s && w.m < 3 && k !== key && find(k)).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0)).slice(0, 4), far = c.std && !reached(c.st)
    return `<div class="two"><div><div class="hero"><div class="face">${coinHTML(done || 0, 132, c.art, { g: 'topo', live: true })}</div><small>Today’s challenge · ${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</small><h2>${esc(c.name)}</h2><p><b>${esc(c.where)}</b></p><p>${esc(c.say)}</p>${paintWith(c, true)}${far ? `<p class="dim">${STATES[c.st]} is still locked on the campaign map. Today’s challenge is open anyway, and a medal here opens the state.</p>` : ''}${done ? `<p><b>${NAME[done]} today.</b> Come back tomorrow for a new one, or keep going.</p>` : ''}<div class="row"><button class="go1" data-day="${key}">${play.now[key]?.day === d && play.now[key].s ? 'Keep Going' : 'Play'}</button><button data-c="${key}">See the Levels</button></div></div>${month(run)}</div><div><h3>Your medals</h3><div class="sums">${sums()}</div>${l.length ? `<h3>Pick up where you left off</h3>${l.map(([k]) => row(k, true)).join('')}` : `<h3>How it works</h3><p>Every state is a puzzle with twelve pieces, one for each challenge. Any four pieces win the state, and winning it opens the ones next door. Get to 270 electoral votes and you’ve won the election.</p><p>The packs hold the odd ones, and each finished pack earns a ribbon.</p><p>Your progress, records and best maps are kept in this browser. Save Everything to a File, under the map button, takes them with you.</p><div class="row"><button data-tab="campaign">See the Map</button></div>`}</div></div>`
  },
  states() {
    const by = (a, b) => (b === 'VA') - (a === 'VA') || STATES[a].localeCompare(STATES[b]), on = ALL.filter(reached).sort(by), off = ALL.filter(s => !reached(s)).sort(by), v = standing(st), n = count(st), m = metal(st)
    const one = k => { const c = count(k), q = standing(k); return `<button data-st="${k}" class="v${q}" aria-pressed="${k === st}"><span>${q ? '' : LOCK}${STATES[k]}</span><small>${q === 3 ? NAME[metal(k)] : c ? `${c} of 12` : `${VOTES[k]}`}</small><i class="track">${STANDARD.map(d => `<u class="m${rec(`${k}.${d.id}`).m}"></u>`).join('')}</i></button>` }
    const line = !v ? `${esc(why(st))}.` : v === 3 ? `A whole state in ${NAME[m].toLowerCase()}.${m < 3 || m < 4 && bright() ? ` Bring every piece up to ${NAME[m + 1].toLowerCase()} and it turns again.` : ''}` : v === 2 ? `Won. ${Cap(few(12 - n))} more ${12 - n === 1 ? 'piece' : 'pieces'} and the whole state turns ${NAME[Math.max(1, Math.min(...STANDARD.map(d => rec(`${st}.${d.id}`).m).filter(Boolean)))].toLowerCase()}.` : `${n ? `${Cap(few(WIN - n))} more ${WIN - n === 1 ? 'piece wins' : 'pieces win'} it.` : 'Any four pieces win it.'}`
    return `<div class="split"><div class="pick" role="group" aria-label="State"><h4>Open</h4>${on.map(one).join('')}${off.length ? `<h4>Locked</h4>${off.map(one).join('')}` : ''}</div><div class="have"><div class="stage v${v}"><div class="hd"><h2>${STATES[st]}</h2><span class="evn">${many(VOTES[st], 'vote')}</span><button data-tab="campaign">The Whole Map</button></div><p class="dim">${line}</p><div class="hold">${puzzle(st)}</div>${v ? '' : `<div class="row">${passes() > 0 ? '<button class="go1" data-pass>Use a Free Pass</button>' : ''}</div>`}<p class="dim lit">${facts1(st)}</p></div><div class="list">${STANDARD.map(d => row(`${st}.${d.id}`)).join('')}</div></div></div>`
  },
  packs() {
    const v = votes(), sec = p => { const o = packOpen(p), n = packCount(p), k = ribbon(p), at = PACK_AT[p.id]; return `<section class="pk ${o ? '' : 'shut'}" id="pk-${p.id}"><div class="ph1">${band(p, k, 'big')}<div><h2>${esc(p.name)}</h2><p class="dim">${esc(p.about)}${p.catch ? ` ${esc(p.catch)}` : ''}</p></div><small>${o ? k ? `${NAME[k]} ribbon` : `${n} of ${p.list.length}` : `${LOCK} ${at} votes`}</small></div>${o ? `<div class="list">${p.list.map(d => row(`${p.id}.${d.id}`)).join('')}</div>` : `<span class="pro"><i style="width:${Math.min(100, v / at * 100)}%"></i></span><p class="dim">Opens at ${at} electoral votes. You have ${v}.</p>`}</section>` }
    const l = [...EVERY].sort((a, b) => packOpen(b) - packOpen(a) || (PACK_AT[a.id] - PACK_AT[b.id])), mine = ribbons(), next = l.find(p => !packOpen(p))
    return `<div class="rack"><div><h2>Ribbons</h2><p class="dim">Win a medal in every challenge of a pack and its ribbon is yours. All silver, and the star on it turns silver.</p></div><div class="ribs" role="img" aria-label="${mine} of ${EVERY.length} ribbons earned">${EVERY.map(p => band(p)).join('')}</div></div><div class="packs">${l.map(sec).join('')}</div>`
  },
  awards() {
    const mine = play.secret.filter(s => s.d), left = play.secret.length - mine.length, first = mine.length ? `<section><h2>Just for you</h2><p class="dim">Someone wrote these for you.${left ? ` ${left === 1 ? 'One is' : `${Cap(few(left))} are`} still hidden.` : ''}</p><div class="tiles">${mine.map(s => tile({ id: '', name: s.t, text: s.m, art: 'heart', fixed: 3 }, 3)).join('')}</div></section>` : ''
    const [have, all] = total(), near = nearest(), l = kind ? GROUPS.filter(([n]) => n === kind) : GROUPS
    return `<div class="aw"><div class="count1"><b>${have}</b><span>of ${all} earned</span></div><div class="set kinds" role="group" aria-label="Kind">${[['', 'All'], ...GROUPS.map(([n]) => [n, n])].map(([k, t]) => `<button data-kind="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div></div>${!kind && near.length ? `<section><h2>Almost there</h2><div class="tiles">${near.map(b => tile(b)).join('')}</div></section>` : ''}${kind ? '' : first}${l.map(([n, all1]) => { const l = listed(all1), h = l.filter(b => level(b)).length, L = n === 'Hidden' ? [...l].sort((a, b) => level(b) - level(a)) : l; return `<section><h2>${n}</h2><p class="dim">${n === 'Hidden' ? `${h} of ${l.length} found. No clues.` : `${h} of ${l.length} earned.`}</p><div class="tiles">${L.map(b => tile(b)).join('')}</div></section>` }).join('')}`
  },
  looks() {
    const flat = !S.set.topo && !S.set.streets && !S.set.sat, l = [...LOOKS].sort((a, b) => !a.id ? -1 : !b.id ? 1 : opened(b) - opened(a) || dist(a) - dist(b))
    return `<div class="lk1"><p class="dim">A look paints the whole map: the districts, their borders, the water and the lettering. The parties keep their own colors.</p>${flat || !LOOK().live ? '' : '<p>Looks show on the Plain background, and yours is set to something else. <button data-plain>Switch to Plain</button></p>'}</div><div class="gallery big">${l.map(l => { const o = opened(l), on = (S.set.look || '') === l.id, [a, b, t] = toward(l); return `<button data-look="${l.id}" class="${o ? '' : 'no'}" aria-pressed="${on}"><span class="swt"><canvas data-sw="${l.id}" width="600" height="340"></canvas>${o ? '' : LOCK}</span><b>${esc(l.name)}</b><small>${esc(l.say)}</small>${on ? '<em>In use</em>' : o ? '<em class="dim">Tap to use</em>' : `<em class="dim">${esc(t)}</em><span class="pro"><i style="width:${Math.min(100, a / b * 100)}%"></i></span>`}</button>` }).join('')}</div>`
  },
}
// This month's daily challenges, each day in the metal he won
const month = run => {
  const t = new Date(), y = t.getFullYear(), m = t.getMonth(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), d = i => today(new Date(y, m, i)), won1 = Array.from({ length: n }, (_, i) => play.daily[d(i + 1)] ?? 0), k = won1.filter(Boolean).length
  return `<div class="month"><div><h3>${t.toLocaleDateString(undefined, { month: 'long' })}</h3><p class="dim">${k ? `${many(k, 'daily challenge')} done${run > 1 ? `, ${run} days in a row` : ''}.` : 'A new challenge every day. Each one you finish goes on the calendar.'}</p></div><div class="days">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<b>${x}</b>`).join('')}${'<i></i>'.repeat(first)}${won1.map((w, i) => `<span class="${i + 1 === t.getDate() ? 'now' : ''}">${w ? coinHTML(w, 38, 'round-star', { z: .8 }) : ''}<em>${i + 1}</em></span>`).join('')}</div></div>`
}
const dist = l => { const [a, b] = toward(l); return 1 - a / b }
const streak = () => { let n = 0; const d = new Date(); if (!play.daily[today(d)]) d.setDate(d.getDate() - 1); while (play.daily[today(d)]) { n++; d.setDate(d.getDate() - 1) } return n }
const facts1 = k => { const s = find(`${k}.warm`), c = find(`${k}.experts`); return `${s.lv === 'congress' ? `${s.n} House districts` : `One House seat, so these use the ${s.n} state Senate districts`}${c.w.real !== 'the real map' ? '. Vermont’s real Senate districts elect one to three senators each, so there’s no equal map to beat. The computer drew one' : ''}.` }
const TABS = [['campaign', 'Campaign'], ['today', 'Today'], ['states', 'States'], ['packs', 'Packs'], ['awards', 'Achievements'], ['looks', 'Looks']]
export function show(keepTop) {
  const top = keepTop ? box.querySelector('.in')?.scrollTop ?? 0 : 0, was = box.querySelector('.pick'), side = [was?.scrollTop ?? 0, was?.scrollLeft ?? 0], right = keepTop ? box.querySelector('.have')?.scrollTop ?? 0 : 0
  box.innerHTML = `<div class="ph"><h2>Challenges</h2><div class="set" role="tablist">${TABS.map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}" aria-controls="playIn" tabindex="${tab === k ? 0 : -1}">${t}</button>`).join('')}</div><button data-shut aria-label="Close challenges">✕</button></div><div class="in ${tab}" id="playIn" role="tabpanel">${VIEW[tab]()}</div>`
  box.querySelector('.in').scrollTop = top; const p = box.querySelector('.pick'); if (p) { p.scrollTop = side[0]; p.scrollLeft = side[1]; if (!keepTop) p.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); if (right) box.querySelector('.have').scrollTop = right }
  const t = box.querySelector('[role=tab][aria-selected=true]'), row1 = t.parentElement; if (row1.scrollWidth > row1.clientWidth) row1.scrollLeft = t.offsetLeft - row1.offsetLeft - (row1.clientWidth - t.offsetWidth) / 2   // a phone can't show all six tabs
  if (tab === 'campaign') mount(box, s => { st = s; tab = 'states'; show() })
  if (tab === 'states') fit(); if (tab === 'looks') swatches()
}
// The puzzle, and any piece won since he last looked drops into place
async function fit() {
  const at = st, host = box.querySelector('.plate.st'), now = STANDARD.map(d => rec(`${at}.${d.id}`).m).join(''), was = play.see[at] ?? ''; host.dataset.tall = String(Math.max(190, Math.min(400, innerHeight - 330))); await mountState(box, sheet); if (st !== at || !host.isConnected || now === was) return
  play.see[at] = now; keepPlay(); const i = [...now].findIndex((m, j) => +m > +(was[j] ?? 0)); if (i >= 0 && (was || [...now].filter(m => +m).length === 1)) snap(host, i)
}
// Each look, painted for real on a little map of today's Virginia
let small = null
async function swatches() {
  const { swatch } = await import('./atelier.js'), l = [...box.querySelectorAll('[data-sw]')]; small ??= await (await import('./national.js')).lines('VA', 119); const X = 600, Y = 340, k = .79, pts = small.features.map(f => f.geometry.coordinates.map(p => p.map(r => r.map(([a, b]) => [a * k, -b])))), b = [1e9, 1e9, -1e9, -1e9]; for (const f of pts) for (const p of f) for (const [x, y] of p[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) }
  const z = Math.min((X - 70) / (b[2] - b[0]), (Y - 56) / (b[3] - b[1])), dx = (X - (b[2] - b[0]) * z) / 2 - b[0] * z, dy = (Y - (b[3] - b[1]) * z) / 2 - b[1] * z, pic = document.createElement('canvas'); pic.width = X; pic.height = Y; const x = pic.getContext('2d', { willReadFrequently: true })
  for (const c of l) {
    await new Promise(requestAnimationFrame); if (!c.isConnected) return; const L = LOOKS.find(q => q.id === c.dataset.sw); x.fillStyle = 'rgb(1,2,3)'; x.fillRect(0, 0, X, Y); pts.forEach((f, i) => { x.fillStyle = L.hues[i % 12]; x.beginPath(); for (const p of f) for (const r of p) { r.forEach(([a, e], j) => j ? x.lineTo(a * z + dx, e * z + dy) : x.moveTo(a * z + dx, e * z + dy)); x.closePath() } x.fill('evenodd') })
    const plain = () => { x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = L.line; for (const f of pts) for (const p of f) { x.beginPath(); p[0].forEach(([a, e], j) => j ? x.lineTo(a * z + dx, e * z + dy) : x.moveTo(a * z + dx, e * z + dy)); x.closePath(); x.stroke() } c.getContext('2d').drawImage(pic, 0, 0) }
    try { if (!L.live || !swatch(L.id, pic, c, 2)) plain() } catch { plain() } c.classList.add('up')
  }
}
box.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key], l = e.target.closest('[role=tablist]') && [...box.querySelectorAll('[role=tab]')]; if (!k || !l) return; e.preventDefault(); tab = l[(l.indexOf(e.target) + k + l.length) % l.length].dataset.tab; show(); box.querySelector(`[role=tab][data-tab=${tab}]`).focus() })
box.addEventListener('click', e => {
  const b = e.target.closest('button')?.dataset; if (!b) return
  if ('shut' in b) shutScreen(); else if (b.tab) { tab = b.tab; show() } else if (b.kind !== undefined) { kind = b.kind; show() } else if (b.st) { const was = tab; st = b.st; tab = 'states'; show(was === 'states'); box.querySelector('.have')?.scrollTo?.(0, 0) } else if (b.day) { const w = play.now[b.day]; w?.s && w.day !== today() ? sheet(b.day) : start(b.day, { fresh: w?.day !== today() }) } else if (b.c) sheet(b.c)
  else if (b.b) detail(b.b); else if ('pass' in b) ask(st, () => show()); else if ('plain' in b) { S.set.topo = S.set.streets = S.set.sat = 0; dispatchEvent(new Event('look')); show(true) } else if (b.look !== undefined) { const l = LOOKS.find(x => x.id === b.look); if (!opened(l)) return peek(l); wear(b.look); say(l.id ? `${l.name} is on` : 'Back to the standard look'); show(true) }
})
addEventListener('flew', () => { keepPlay(); check({ type: 'pass' }); if (!box.hidden) show(true) }); addEventListener('played', () => { if (!box.hidden && !$('dlg').open) show(true) })
// A look he hasn't earned yet, larger
function peek(l) { const [a, b, t] = toward(l), src = box.querySelector(`[data-sw="${l.id}"]`); dialog(`<h2>${esc(l.name)}</h2><p>${esc(l.say)}</p>${src ? `<img class="shot" src="${src.toDataURL('image/webp', .92)}" alt="${esc(l.name)} on a map of Virginia">` : ''}<p><b>${esc(t)}.</b> ${b > 1 ? `You have ${a} of ${b}.` : ''}</p><span class="pro"><i style="width:${Math.min(100, a / b * 100)}%"></i></span><div class="row"><button class="go1" data-x autofocus>OK</button></div>`) }
// A second tap for anything that can't be taken back
const sure = (b, t = 'Sure?') => { if (b.textContent === t) return true; b.textContent = t; return false }
// What a challenge asks, before he starts it
export function sheet(key) {
  const c = find(key), r = rec(key), w = play.now[key], told = { levels: c.levels.slice(0, r.m > 2 ? 4 : 3) }, no = key !== daily() && shut(key), after = k => r.m > k && r.t[k + 1] !== undefined ? `<small>${clockText(r.t[k + 1])} · ${strokes(r.s[k + 1])}</small>` : ''
  const going = w?.s || w?.m, d = dialog(`<div class="win sh">${coinHTML(r.m, 112, c.art, { g: 'topo', live: true })}<div><h2>${esc(c.name)}</h2><p class="dim">${esc(c.where)}</p><p>${esc(c.say)}</p></div></div>${c.def.more ? `<p class="${c.def.twist ? 'catch' : ''}">${esc(c.def.more)}</p>` : ''}${paintWith(c)}<ul class="goal">${rungs(c, r.m, { after })}</ul><p class="dim">${base(c)}${uses(told, SEATS) ? ' Seats use the 2020 vote for president.' : uses(told, BLEND) ? ' The party scores use a blend of the 2016 to 2020 elections.' : ''}</p>${r.m ? `<h3>What it shows</h3><p>${esc(c.def.shows[0])}</p><p class="dim"><a href="${esc(c.def.shows[2])}" target="_blank" rel="noopener">${esc(c.def.shows[1])}</a></p>` : ''}<div class="row stick">${no ? `<p class="lockline">${LOCK} ${esc(no)}</p>` : `<button class="go1" data-go autofocus>${going ? 'Keep Going' : r.m ? 'Play Again' : 'Play'}</button>${going ? '<button data-new>Start Over</button>' : ''}`}${r.m ? '<button data-best>My Best Map</button><button data-pic>Victory Picture</button>' : ''}<button data-x>Close</button></div>`)
  const g = d.querySelector('[data-go]'); if (g) g.onclick = () => start(key, { fresh: !going }); const n = d.querySelector('[data-new]'); if (n) n.onclick = () => sure(n) && start(key, { fresh: true })
  const busy = w?.s && !w.done && (w.m ?? 0) < r.m, pic = d.querySelector('[data-pic]'); if (pic) pic.onclick = () => (!busy || sure(pic, 'Replace My Unfinished Map?')) && picture(key)
  const b = d.querySelector('[data-best]'); if (b) b.onclick = async () => { if (busy && !sure(b, 'Replace My Unfinished Map?')) return; const m = (await maps.all().catch(() => [])).find(x => x.id === mapId('best', key)); if (!m) return say('That map isn’t in this browser'); await start(key, { from: m }) }
}
