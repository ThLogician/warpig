// The card beside the pointer: a state, a seat, a county, or how one of them moved between two maps. And the form for typing in a race.
import { S, STATES, group } from './model.js'
import { now, against, races, main, seats, top2, held, fill, tones, party, leadOf, how, id, title, PLACES, PARTY, REDREW, OFFICE, pairOf, sharesOf, evOf, winners, put, longDay, here, rank, called, byDistrict } from './results.js'
import { LEG, shape, part, tag, district, chamber, names, elections } from './legs.js'
import { esc, num, dialog } from './ui.js'
import { termSpecials } from './story.js'
const H = document.getElementById('hover'), bright = () => document.documentElement.dataset.theme === 'light'
export const ink = p => p === 'D' || p === 'R' ? `class="m ${p}"` : p ? `class="m" style="color:${tones(p)[bright() ? 1 : 3]}"` : 'class="m"'
// A share and the votes behind it are both in the card from the start. Shift only changes which one shows (see shifted in app.js), so it answers at once
export const both = (share, votes) => `<span class="share">${share}</span><span class="votes">${votes}</span>`
const bar = (name, n, total, p, cell) => `<div class="bar" style="background:linear-gradient(90deg,${tones(p)[1]} ${total ? n / total * 100 : 0}%,${tones(p)[3]}66 0)"><span>${esc(name)}</span>${cell ?? both((n / total * 100).toFixed(2) + '%', num(n))}</div>`
// Real votes, counted: not a lead or a share he typed in, nor a race whose sources have only the winner or the shares
const counted = r => r.total > 1 && !r.bare && !r.share && !r.off && !r.t?.n && !r.t?.q
const signed = v => `${v < -.005 ? '\u2212' : '+'}${Math.abs(v).toFixed(2)}`
// Who led one race, and everyone's share and votes
function body(r) {
  if (r.off) return `<span class="m">Not up</span>${r.edited ? '<em>Switched off on your map</em>' : ''}`
  if (r.diff) return change(r)
  const t = r.t ?? {}, known = r.total > 1 && !t.n, few = r.n > 1 ? r.n + 3 : 8, l = r.c.filter((q, i) => (q[3] || i < r.n) && (!r.pair || q[2] === 'D' || q[2] === 'R')), tot = r.pair || r.total, shares = t.q || r.share, cap = r.pair ? 'Two-party voteshare' : 'Voteshare'
  const head = r.wins ? tie(r) : !r.w ? 'Tossup' : r.bare ? leadOf(r.w, r.m) : r.only ? t.n && !t.o || t.leg || t.p && !known ? r.who : `${r.who}, no opponent` : `${r.who} +${r.m.toFixed(1)}`
  return `<span ${ink(r.w)}>${esc(head)}</span>${r.bare ? '<em>Changed on your map</em>' : known ? `<em class="cap">${shares ? cap : both(cap, 'Votes')}${r.share ? ', changed on your map' : ''}</em>${l.slice(0, few).map(q => bar(q[0], q[3], tot, q[2], shares ? `<span>${(+q[3]).toFixed(1)}%</span>` : undefined)).join('')}${l.length > few ? `<em>and ${l.length - few} more</em>` : ''}` : r.n > 1 ? `<em class="cap">${r.c.slice(0, r.n).map(q => esc(q[0])).join(', ')}</em>` : ''}`
}
const tie = r => { const o = {}; for (const p of r.wins) o[p] = (o[p] ?? 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${n} ${party(p, n === 1 ? 0 : 1)}`).join(', ') }
function change(r) {   // each candidate's share, and how far it is from the same party's in the other map
  const o = r.was, head = `<span ${ink(r.w)}>${r.w ? `${leadOf(r.w, r.m)} shift` : o ? 'No change' : 'Nothing to compare with'}</span>`; if (!o || r.bare && o.bare) return head
  const list = r.bare ? Object.entries(sharesOf(r)).map(([p, v]) => [party(p), p, v]) : r.c.filter(q => q[3]).slice(0, 5).map(q => [q[0], q[2], q[3] / (r.pair || r.total) * 100, q[3]]), was = sharesOf(o), seen = new Set(), then = counted(r) && counted(o) && o.c.reduce((m, q) => { m[q[2]] = (m[q[2]] ?? 0) + q[3]; return m }, {})
  return `${head}<em class="cap">${esc(title(now(), 1))}, and the change since ${esc(title(against(), 1))}</em>${list.map(([n, p, v, q]) => { const b = seen.has(p) ? undefined : was[p], share = `${v.toFixed(1)}% <b>${b === undefined ? 'new' : signed(v - b) + '%'}</b>`, a = b === undefined ? undefined : then?.[p]; seen.add(p); return bar(n, v, 100, p, then ? both(share, `${num(q)} <b>${a === undefined ? 'new' : `${q < a ? '\u2212' : '+'}${num(Math.abs(q - a))}`}</b>`) : `<span>${share}</span>`) }).join('')}`
}
const notes = r => `${!r.diff && how(r) ? `<em>${esc(how(r))}</em>` : ''}${r.flip ? '<em>Changed parties since the last election</em>' : ''}`
const special = (st, d) => S.cmp ? '' : termSpecials(st).filter(x => x.d === d).map(x => `<hr><em class="cap">${x.day ? `${x.t.t ? 'Took the seat' : 'Special election'}${x.t.t ? ' ' : ', '}${longDay(x.day)}` : 'Took the seat partway through the term'}</em>${body(x)}`).join('')
// ---- a state's legislature ----
// One district: every race in it, and whoever wasn't up
function district1(st, d) {
  const { k, y } = now(), { l, h } = here(st, d), title1 = `<b>${esc(district(st, k, d))}</b>`; if (!l.length && !h.length) return `${title1}<em>${S.cmp ? 'Nothing to compare here' : 'No result for this seat in WarPig\u2019s sources'}</em>`
  const one = (r, i) => `${i ? '<hr>' : ''}${l.length > 1 && part(st, k, r.d) ? `<em class="cap">${part(st, k, r.d)}</em>` : ''}${body(r)}${notes(r)}`
  return title1 + l.map(one).join('') + (l.length ? h.length ? `<em>Not up: ${h.map(x => `${esc(x.who)} (${x.w}), elected in ${x.since}`).join('; ')}</em>` : '' : `${h.map(x => `<span ${ink(x.w)}>${esc(x.who)}</span>`).join('<br>')}<em>Not up in ${y}. Elected in ${h[0].since}</em>`)
}
// The whole chamber. Up to 60 seats are buttons with their numbers. A bigger one is a small square for each seat, from the safest Democratic one to the safest Republican one
const strength = (r, p) => { const v = r.held ? 300 : r.only ? 200 : r.m ?? 0; return rank(p) <= rank('G') ? -v - 1 : rank(p) < rank('L') ? 0 : v + 1 }
export function squares(st, k = now().k) {
  const l = races(st).filter(r => !r.t?.z), h = S.cmp ? [] : held(st), n = l.reduce((a, r) => a + r.n, 0) + h.length; if (!n) return ''
  if (n <= 60 && !names(st, k)) return `<div class="sq4">${[...l, ...h.filter(r => r.d)].sort((a, b) => shape(a.d) - shape(b.d) || a.d - b.d).map(r => `<button data-seat="${r.d}" class="${r.flip && S.set.flips ? 'fl' : ''}" style="background:${fill(r)}" aria-label="${esc(called(r))}">${tag(st, k, r.d)}${r.n > 1 ? `<sup>${r.n}</sup>` : ''}</button>`).join('')}</div>`
  return `<div class="waf" role="img" aria-label="Every seat, colored by who won it">${[...l, ...h].flatMap(r => (r.wins && !r.diff ? r.wins : Array(r.n).fill(r.w)).map(p => [p ? strength(r, p) : 0, p && r.m !== 0 ? tones(p)[r.held || r.only ? 0 : group(r.m)] : fill(r)])).sort((a, b) => a[0] - b[0]).map(([, c]) => `<i style="background:${c}"></i>`).join('')}</div>`
}
export const none = (st, k) => st === 'NE' && k === 'L' ? 'Nebraska\u2019s legislature has one chamber. It\u2019s under State Senate' : st === 'DC' ? 'Washington has a council, not a legislature' : st === 'PR' ? 'Puerto Rico\u2019s legislature isn\u2019t in WarPig\u2019s sources' : `Nothing on record for ${now().y}`
export const upText = (st, k, y) => { const l = races(st).filter(r => !r.t?.z), up = l.reduce((a, r) => a + r.n, 0), n = up + held(st).length; return !up ? 'No election that year' : up === n ? `All ${n} seats were up` : `${up} of ${n} seats were up` }
function chamber1(st) {
  const { k, y } = now(), c = seats(st, !S.cmp), t = top2(c), [a, b] = t; if (!a && !c.T) return `<b>${PLACES[st]}</b><em>${none(st, k)}</em>`
  return `<b>${PLACES[st]}</b><span ${ink(b && a[1] === b[1] ? null : a?.[0])}>${S.cmp ? `${t.map(([p, n]) => `${n} toward ${p}`).join(', ') || 'No change'}` : !a ? 'No leader' : b && a[1] === b[1] ? `Tied ${a[1]}\u2013${b[1]}` : `${party(a[0], 1)} ${a[1]}\u2013${t.slice(1).map(x => x[1]).join('\u2013') || 0}`}</span><em class="cap">${chamber(st, k)}${S.cmp ? '' : `<br>${upText(st, k, y)}`}</em>${squares(st)}`
}
// a: [state, district], or [state, null] for all of it. seat: a county on screen
export function card([st, d], county) {
  const { k, y } = now(); if (LEG(k)) return !d ? chamber1(st) : district1(st, d); const list = races(st)
  if (county) return `<b>${esc(county.name)}</b>${body(county)}${county.total && !county.diff ? `<em>${num(county.total)} votes</em>` : ''}`
  if (k !== 'H') {
    const l = d ? list.filter(r => r.d === d) : list, r0 = l[0]; if (!r0) { const h = held(st); return `<b>${PLACES[st]}</b>${h.length ? `<span ${ink(h[0].w)}>${h.map(x => esc(x.who)).join(' and ')}</span><em>${k === 'S' ? 'No Senate race' : 'No race for governor'} in ${y}</em>` : `<em>${k === 'P' ? 'Didn\u2019t vote for president' : 'No race'} in ${y}</em>`}` }
    const one = (r, sub) => `${sub}${k === 'P' ? votesCast(r) : ''}${body(r)}${notes(r)}`; if (k === 'P') return one(r0, `<b>${d ? id(st, d, 'P') : PLACES[st]}</b>`) + (!d && l.length > 1 ? `<div class="sq4">${l.slice(1).map(r => `<button data-seat="${r.d}" style="background:${fill(r)}" aria-label="${id(st, r.d, 'P')}">${r.d}</button>`).join('')}</div>` : '')
    return `<b>${PLACES[st]}</b>` + l.map((r, i) => one(r, i ? '<hr>' : '')).join('') + (k === 'S' && l.length < 2 && held(st).length ? `<em>Not up: ${held(st).map(x => `${esc(x.who)} (${x.w})`).join(', ')}</em>` : '')
  }
  if (d === null) {
    if (!list.length) return `<b>${PLACES[st]}</b><em>No House seats in ${y}</em>`; const c = seats(st), t = top2(c), [a, b] = t, T = c.T
    return `<b>${STATES[st]}</b><span ${ink(b && a[1] === b[1] ? null : a?.[0])}>${S.cmp ? `${t.map(([p, n]) => `${n} toward ${p}`).join(', ') || 'No change'}` : !a ? 'No leader' : b && a[1] === b[1] ? `Tied ${a[1]}\u2013${b[1]}` : `${party(a[0], 1)} ${a[1]}\u2013${t.slice(1).map(x => x[1]).join('\u2013') || 0}`}</span><div class="sq4">${list.map(r => `<button data-seat="${r.d}" class="${r.flip && S.set.flips ? 'fl' : ''}" style="background:${fill(r)}" aria-label="${id(st, r.d)}">${r.d || 'AL'}${r.n > 1 ? `<sup>${r.n}</sup>` : ''}</button>`).join('')}</div>${T && !S.cmp ? `<em>${T} with no leader</em>` : ''}`
  }
  if (d < 0) return `<b>${PLACES[st]}</b><em>This land wasn\u2019t in any district in ${y}</em>`; const r = list.find(x => x.d === d) ?? (list.length === 1 ? list[0] : null); if (!r) return `<b>${id(st, d)}</b><em>${list.length ? 'No result for this seat' : `No House election here in ${y}`}</em>`
  return `<b>${id(st, r.d)}</b>${body(r)}${notes(r)}${y === 2026 && REDREW.includes(st) && !r.edited ? '<em>New district lines since 2024</em>' : ''}${special(st, r.d)}`
}
const votesCast = r => { const n = evOf(r); if (!n || r.diff) return ''; const c = (r.ev ?? []).filter(e => e[1]).map(([i, v]) => [r.c[i]?.[1] ?? 'Others', v]), split = c.length > 1 && !r.edited; return `<em class="cap">${n} electoral ${n === 1 ? 'vote' : 'votes'}${split ? `. Cast: ${c.map(([w, v]) => `${esc(w)} ${v}`).join(', ')}` : ''}</em>` }

// ---- typing in a race: every candidate's share, name and party ----
let open1 = null
export const typing = () => !!open1
export function form(st, d, after) {   // opens in the card itself, the way JacksonJude's does. Tapping another race saves this one first
  const r = races(st).find(x => x.d === d) ?? races(st)[0]; if (!r) return false; const k = id(st, r.d, r.k), s = sharesOf(r), more = LEG(r.k) ? here(st, r.d).l : [], nm = S.chart?.n ?? {}
  let l = r.bare || r.off || !r.c.length ? ['D', 'R'].map(p => [nm[p] ?? (r.c.find(q => q[2] === p)?.[0] ?? party(p)), p, Math.round((s[p] ?? 0) * 100) / 100]) : r.c.filter((q, i) => q[3] || i < 1).slice(0, 12).map(q => [q[0], q[2], Math.round(q[3] / (r.pair || r.total || 1) * 1e4) / 100]); if (l.length === 1) l.push([party(l[0][1] === 'D' ? 'R' : 'D'), l[0][1] === 'D' ? 'R' : 'D', 0]); const touched = new Set()
  const ps = p => [...new Set([p, 'D', 'R', 'I', 'L', 'G', ...Object.keys(S.chart?.p ?? {}), ...(now().y < 1950 ? ['W', 'F', 'DR', 'KN', 'PO', 'PG', 'SO'] : [])])], total = () => l.reduce((a, q) => a + (+q[2] || 0), 0)
  const draw = at => {
    H.innerHTML = `<form class="ed"><b>${LEG(r.k) ? esc(district(st, r.k, r.d)) : r.k === 'H' || r.k === 'P' && r.d ? k : PLACES[st] + (r.sp ? ', special election' : '')}</b>${more.length > 1 ? `<div class="seg" role="radiogroup" aria-label="Seat">${more.map((x, i) => `<button type="button" role="radio" data-sib="${x.d}" aria-checked="${x.d === r.d}">${part(st, r.k, x.d) || (x.t?.s ? 'Special' : `Race ${i + 1}`)}</button>`).join('')}</div>` : ''}${l.map((q, i) => `<div class="er"><select data-p="${i}" aria-label="Party" style="background:${tones(q[1])[1]}">${ps(q[1]).map(p => `<option value="${p}" ${p === q[1] ? 'selected' : ''}>${esc(party(p))}</option>`).join('')}<option value="+">New Party\u2026</option></select><input data-n="${i}" value="${esc(q[0])}" maxlength="60" aria-label="Name" autocomplete="off"><input data-v="${i}" type="number" min="0" max="100" step="0.01" value="${q[2]}" aria-label="Share in percent" inputmode="decimal"><button type="button" data-cut="${i}" aria-label="Remove" ${l.length < 2 ? 'disabled' : ''}>\u2715</button></div>`).join('')}<div class="er tot"><button type="button" data-more>+ Add a Candidate</button><span id="edt"></span></div><div class="go"><button class="go1">Save</button><button type="button" data-real>Real Result</button><button type="button" data-offb>${r.off ? 'Switch On' : 'Switch Off'}</button><button type="button" data-no aria-label="Cancel">\u2715</button></div></form>`; tell(); if (at !== undefined) { const e = H.querySelector(`[data-v="${at}"]`); e?.focus(); e?.select() }
  }, tell = () => { const t = total(), e = H.querySelector('#edt'); if (e) { e.textContent = `${t.toFixed(1)}%`; e.className = Math.abs(t - 100) > .05 ? 'warn' : ''; e.title = 'Shares are scaled to 100% when you save' } }
  const close = () => { open1 = null; H.onsubmit = H.oninput = H.onchange = H.onkeydown = null; H.classList.remove('form') }, commit = () => { const t = total(); close(); if (t > 0) put({ [k]: { c: l.filter(q => q[0].trim() || +q[2]).map(([n, p, v]) => [n.trim().slice(0, 60) || party(p), p, Math.round((+v || 0) / t * 1e5) / 1e3]) } }); after(true) }
  open1 = { save: commit, cancel: () => { close(); after(false) }, k }; H.classList.add('form'); draw(0)
  H.onsubmit = e => { e.preventDefault(); commit() }
  H.oninput = e => { const { n, v } = e.target.dataset; if (n) l[+n][0] = e.target.value; else if (v) { l[+v][2] = Math.max(0, Math.min(100, +e.target.value || 0)); touched.add(+v); const free = l.map((_, i) => i).filter(i => !touched.has(i)), left = Math.max(0, 100 - [...touched].reduce((a, i) => a + (+l[i][2] || 0), 0)), was = free.reduce((a, i) => a + (+l[i][2] || 0), 0); for (const i of free) { l[i][2] = Math.round((was ? l[i][2] / was : 1 / free.length) * left * 100) / 100; const b = H.querySelector(`[data-v="${i}"]`); if (b) b.value = l[i][2] } tell() } }
  H.onchange = e => { const i = e.target.dataset.p; if (i === undefined) return; if (e.target.value === '+') { newParty(p => { if (p) l[+i][1] = p; draw() }); return } l[+i][1] = e.target.value; draw() }
  H.onkeydown = e => { const v = e.target.dataset?.v; if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && v !== undefined) { e.preventDefault(); const b = H.querySelector(`[data-v="${+v + (e.key === 'ArrowDown' ? 1 : -1)}"]`); b?.focus(); b?.select() } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); open1?.cancel() } }
  H.querySelector('form').parentNode.onclick = e => { const b = e.target.closest('button'); if (!b || !open1) return; if (b.dataset.sib) { if (+b.dataset.sib === r.d) return; const t = total(); close(); if (t > 0 && touched.size) put({ [k]: { c: l.map(([n, p, v]) => [n.trim().slice(0, 60) || party(p), p, Math.round((+v || 0) / t * 1e5) / 1e3]) } }); form(st, +b.dataset.sib, after); return } if (b.dataset.cut) { l.splice(+b.dataset.cut, 1); touched.clear(); draw() } else if ('more' in b.dataset) { l.push(['', 'I', 0]); touched.clear(); draw(); H.querySelector(`[data-n="${l.length - 1}"]`).focus() } else if ('real' in b.dataset) { close(); put({ [k]: null }); after(true) } else if ('offb' in b.dataset) { close(); put({ [k]: r.off ? null : 'off' }); after(true) } else if ('no' in b.dataset) open1.cancel() }
  return true
}
export const settle = () => { if (open1) { open1.save(); return true } return false }, forget = () => open1?.cancel()
// A party of his own: a name and one color. The other shades are made from it
export function newParty(then) {
  const d = dialog('<form method="dialog"><h2>New party</h2><label>Name<input id="pn" maxlength="40" required placeholder="Bull Moose" autocomplete="off"></label><label>Color<input id="pc" type="color" value="#2e9e62"></label><div class="row"><button class="go1" value="ok">Add</button><button value="no" formnovalidate>Cancel</button></div></form>')
  d.addEventListener('close', () => { const n = d.querySelector('#pn')?.value.trim(); if (d.returnValue !== 'ok' || !n) return then(null); let c = 'X', i = 1; const have = S.chart.p ??= {}; while (have[c + i] || PARTY[c + i]) i++; have[c + i] = { n, c: d.querySelector('#pc').value }; d.returnValue = ''; then(c + i) }, { once: true })
}
