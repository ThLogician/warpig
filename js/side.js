// The right-hand column: ring chart, party buttons, and the seats inside each slice.
import { S, SHADE, TOSS, GROUPS, group, MORE, duo } from './model.js'
import { now, against, tones, label as short, party as nameOf, rank, races, main, everyone, tally as count, popular, slice, title, leadOf, id, PLACES, evOf, byDistrict, called } from './results.js'
import { LEG, district } from './legs.js'
import { $, esc, num, open } from './ui.js'
import { choose, lookAt } from './app.js'
const arc = (r0, r1, a, b) => { const p = (r, t) => `${(100 + r * Math.sin(t)).toFixed(2)} ${(100 - r * Math.cos(t)).toFixed(2)}`, big = Math.abs(b - a) > Math.PI ? 1 : 0, s = b > a ? 1 : 0; return `M${p(r1, a)}A${r1} ${r1} 0 ${big} ${s} ${p(r1, b)}L${p(r0, b)}A${r0} ${r0} 0 ${big} ${1 - s} ${p(r0, a)}Z` }
const size = (a, b) => { const n = String(a).length + String(b).length; return n > 19 ? 'xs' : n > 14 ? 'sm' : '' }
const TAU = Math.PI * 2 * .99999, sum = a => a.reduce((x, y) => x + y, 0), whose = p => (S.draw ? duo[p]?.[1] : { D: 'Democratic', R: 'Republican' }[p]) ?? nameOf(p)
// One ring from a list of slices. Democrats run clockwise from the bottom, Republicans the other way, and everyone else fills the space between.
function band(r0, r1, left, right, all, show) {
  const o = [], put = (a, s, dir) => { if (!s.n) return a; const b = a + dir * s.n / all * TAU, mid = (a + b) / 2, r = (r0 + r1) / 2, full = s.n >= all * .99999, big = s.n / all >= .04; o.push(`<path ${s.k ? `data-k="${s.k}" tabindex="-1"` : ''} d="${full ? `M100 ${100 - r1}A${r1} ${r1} 0 1 1 99.99 ${100 - r1}ZM100 ${100 - r0}A${r0} ${r0} 0 1 0 100.01 ${100 - r0}Z` : arc(r0, r1, a, b)}" fill="${s.c}" fill-rule="evenodd" stroke="#ddd" stroke-width=".8"><title>${esc(s.t)}</title></path>`); if (big) o.push(`<text x="${100 + r * Math.sin(mid)}" y="${100 - r * Math.cos(mid)}" style="pointer-events:none">${show(s.n)}</text>`); return b }
  let a = Math.PI; for (const s of left) a = put(a, s, 1); a = Math.PI; for (const s of right) a = put(a, s, -1); return o.join('')
}
// counts: { D: [held, safe, likely, lean, tilt], R: [...], T } or, with more parties, { by: { D: [...], W: [...] }, T }. votes: { by: { D: n }, total }
export function ring(counts, center, votes) {
  const by = counts.by ?? { D: counts.D, R: counts.R }, ps = Object.keys(by).filter(p => sum(by[p])).sort((a, b) => rank(a) - rank(b)), T = counts.T, all = sum(ps.map(p => sum(by[p]))) + T, tap = !!counts.by, style = votes ? S.set.pie : 'margins'
  if (!all) { $('ring').innerHTML = votes ? `<svg viewBox="0 0 200 200" role="img" aria-label="No seats were up"><circle cx="100" cy="100" r="86" fill="none" stroke="var(--box)" stroke-width="24"/><text class="mid" x="100" y="100" style="font:22px Head,serif">${center}</text></svg>` : ''; return }
  const last = ps.at(-1), split = ps.length > 1 || last === 'R', right = split ? [last] : [], left = ps.filter(p => !right.includes(p)), none = { n: T, c: TOSS, t: `No leader: ${T}`, k: tap ? 'T' : '' }
  const outer = p => by[p].map((n, i) => ({ n, c: (tones(p) ?? SHADE[p])[i], t: `${GROUPS[i]} ${whose(p)}: ${n}`, k: tap ? `${p}.${i}` : '' })), whole = p => ({ n: sum(by[p]), c: tones(p)[1], t: `${whose(p)}: ${sum(by[p])}`, k: tap ? p : '' })
  const seats = (r0, r1) => band(r0, r1, [...left.map(whole), none], right.map(whole), all, String), margins = (r0, r1) => band(r0, r1, [...left.flatMap(outer), none], right.flatMap(outer), all, String)
  const people = (r0, r1) => { const vs = Object.keys(votes?.by ?? {}).filter(p => votes.by[p]).sort((a, b) => rank(a) - rank(b)); if (!vs.length) return `<circle cx="100" cy="100" r="${(r0 + r1) / 2}" fill="none" stroke="var(--box)" stroke-width="${r1 - r0}"/>`; const end = vs.includes(last) ? last : vs.at(-1), one = p => ({ n: votes.by[p], c: tones(p)[1], t: `${whose(p)}: ${(votes.by[p] / votes.total * 100).toFixed(1)}% of the vote, ${num(votes.by[p])}` }); return band(r0, r1, vs.filter(p => p !== end).map(one), [one(end)], votes.total, n => `${(n / votes.total * 100).toFixed(votes.total && n / votes.total > .08 ? 1 : 0)}%`) }
  const words = ps.map(p => `${whose(p)} ${sum(by[p])}`).join(', ') + (T ? `, no leader ${T}` : '')
  $('ring').innerHTML = `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(words)}">${style === 'votes' ? people(74, 98) + seats(49, 74) : style === 'both' ? margins(81, 98) + seats(65, 81) + people(47, 65) : margins(74, 98) + seats(49, 74)}<text class="mid" x="100" y="100" style="font:22px Head,serif">${center}</text></svg>`
}
export function tally(list) { const c = { D: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0], T: 0 }; for (const r of list) { if (r.off) continue; if (r.only) c[r.only][0]++; else if (!r.m) c.T++; else c[r.m > 0 ? 'D' : 'R'][group(r.m)]++ } return c }   // districts he draws have two parties
export function party(counts, pick) {
  const by = counts.by ?? { D: counts.D, R: counts.R }, n = p => sum(by[p] ?? []), ps = [...new Set([...Object.keys(by).filter(n), ...(now().y >= 1856 || !counts.by ? ['D', 'R'] : []), ...(pick ? Object.keys(S.chart?.p ?? {}) : [])])].sort((a, b) => n(b) - n(a) || rank(a) - rank(b)), more = !!counts.by, first = p => more ? short(p) : whose(p)
  const list = ps.length > 6 ? ps.slice(0, 5) : ps, rest = ps.slice(list.length)
  $('party').innerHTML = list.map(p => `<button data-p="${p}" style="background:${tones(p)[1]}" class="${pick && S.pick !== p ? 'off' : ''} ${size(first(p), n(p))}" ${pick ? `aria-pressed="${S.pick === p}"` : ''}><span>${esc(first(p))}</span> <b>${S.cmp && more ? '\u2191' : ''}${n(p)}</b>${more ? '<i data-more aria-hidden="true"></i>' : ''}</button>`).join('') + (rest.length ? `<button data-rest style="background:#6c6e74"><span>Others</span> <b>${sum(rest.map(n))}</b></button>` : '') + (pick && more ? '<button data-add>+ Add a Party</button>' : ''); $('party').dataset.n = Math.min(list.length + (rest.length ? 1 : 0) + (pick && more ? 1 : 0), 7); $('party').dataset.edit = pick ? 1 : ''
}
// Inside a state, for the offices the whole state fills: who got how many votes
function shares(r) {
  const c = r.edited && !r.share ? [] : r.c.filter(q => q[3] > 0), t = r.pair || r.total, k = c.filter((q, i) => i < 2 || q[3] / t >= .02), rest = sum(c.filter(q => !k.includes(q)).map(q => q[3])), one = q => ({ n: q[3], c: tones(q[2])[1], t: `${q[0]}: ${(q[3] / t * 100).toFixed(1)}%` }), l = k.map(q => [rank(q[2]), one(q)]).concat(rest ? [[17, { n: rest, c: tones('O')[1], t: `Others: ${(rest / t * 100).toFixed(1)}%` }]] : []).sort((a, b) => a[0] - b[0]).map(x => x[1])
  $('ring').innerHTML = l.length ? `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(l.map(x => x.t).join(', '))}">${band(56, 98, l.slice(0, -1), l.slice(-1), sum(l.map(x => x.n)), n => `${(n / t * 100).toFixed(1)}`)}<text class="mid" x="100" y="100" style="font:22px Head,serif">${r.y}</text></svg>` : ''; $('ring').onclick = null
  $('party').innerHTML = k.slice(0, 6).map(q => `<button data-p="${q[2]}" class="${size(q[1], '00.0%')}" style="background:${tones(q[2])[1]}"><span>${esc(q[1])}</span> <b>${(q[3] / t * 100).toFixed(1)}%</b><i data-more aria-hidden="true"></i></button>`).join(''); $('party').dataset.n = Math.min(6, k.length)
}
let list = []; const cutTo = t => t.length > 13 ? `${t.slice(0, 12)}\u2026` : t
export function results() {
  const a = now(), st = S.st, own = st && !byDistrict(a.k); if (own && !S.cmp && !S.edit) { const r = races(st).find(x => x.d === (S.race ?? 0)) ?? main(st); if (r && r.c.length && r.total) return shares(r) }
  list = st && (own || S.set.seats === 'state') && !(MORE[st] && !races(st).length) ? LEG(a.k) ? everyone([st]) : races(st) : everyone(); const c = count(list), b = against(), votes = S.cmp ? null : popular(list)
  ring(c, b ? [`${cutTo(title(b, 1))} to`, cutTo(title(a, 1))].map((t, i) => `<tspan x="100" dy="${i ? 15 : -7}" font-size="13">${esc(t)}</tspan>`).join('') : a.chart ? '<tspan font-size="15">My map</tspan>' : a.y, votes ?? { by: {}, total: 0 }); party(c, !!S.edit)
}
// ---- what's in a slice: closest first ----
// A district that fills several seats at once counts for each one
const many = (l, k) => { const [p] = k.split('.'); return l.reduce((n, r) => n + (!LEG(r.k) || r.diff ? 1 : r.wins ? r.wins.filter(q => q === p).length : r.n), 0) }
const rows = k => { const [p, g] = k.split('.'); return slice(list, p, g === undefined ? null : +g) }, unit = r => r.k === 'P' ? `${evOf(r)} EV` : ''
const label = r => LEG(r.k) ? r.held ? `${r.d ? district(r.st, r.k, r.d) : r.st}, ${r.who}` : called(r) : r.held ? `${PLACES[r.st]}, ${r.who}` : r.k === 'H' ? `${id(r.st, r.d)}` : r.k === 'P' ? `${r.d ? id(r.st, r.d, 'P') : PLACES[r.st]}` : `${PLACES[r.st]}${r.sp ? ' (special)' : ''}`, lead = r => r.held ? 'not up' : r.diff ? `${leadOf(r.w, r.m)}` : r.only ? r.t?.n && !r.t.o ? '' : 'no opponent' : `${r.wins ? '' : esc(r.who) + ' '}+${r.m.toFixed(1)}`
const heading = (k, n) => { const [p, g] = k.split('.'); return `${p === 'T' ? 'No leader' : `${g === undefined ? '' : S.cmp && +g === 0 ? '' : GROUPS[+g] + ' '}${whose(p)}`}: ${n}` }
export const peek = k => { const l = rows(k), n = 14; return `<b>${esc(heading(k, many(l, k)))}</b>${l.slice(0, n).map(r => `<div class="pk"><span>${esc(label(r))}</span><span>${lead(r)}${unit(r) ? `, ${unit(r)}` : ''}</span></div>`).join('')}${l.length > n ? `<em>and ${l.length - n} more. Click for all</em>` : ''}` }
$('ring').addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; const l = rows(k); if (!l.length) return; choose(null); const top = l.slice(0, 250); open($('ring'), [{ html: `<b>${esc(heading(k, many(l, k)))}</b>${l.length > 250 ? ' The closest 250 are here. Open a state for all of its seats.' : ''}`, tag: 'p' }, ...top.map((r, i) => ({ t: label(r), s: [lead(r).replace(/&amp;/g, '&').replace(/&#39;/g, '\u2019'), unit(r)].filter(Boolean).join(', '), cut: !i, go: () => lookAt(r) }))]) })
$('ring').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const k = e.target.closest('[data-k]')?.dataset.k; choose(k ? peek(k) : null, e) }); $('ring').addEventListener('pointerleave', () => choose(null))
