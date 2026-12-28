// The details panel: the numbers for a district, the state, or whatever is under the pointer, in the order he chose. A second one can sit below the first.
import { S, STATES, SHADE, lead, keep } from './model.js'
import { $, esc, num, pct, signed, dialog, word } from './ui.js'
import { shares, votesOf, voteName, voteSaid, howReal, pviText, lean, recent } from './plan.js'
import { icon } from './icons.js'
import { way, fetchMore, money } from './shade.js'
import * as dr from './draw.js'
const LEVELS = [['district', 'Current District'], ['state', 'Whole State'], ['county', 'County under the pointer'], ['unit', 'Precinct under the pointer'], ['block', 'Block under the pointer']]
export const PARTS = { off: 'Off ideal', shape: 'Shape scores and counties split', pvi: 'PVI', votes: 'Votes', vap: 'Voting-age people', land: 'The land', all: 'Everyone', cvap: 'Citizens of voting age', life: 'Education, income and density' }
let seen = -1, block = -1, part   // part: the district of the piece under the pointer, where a precinct is split
export const forget = () => { seen = -1; block = -1; part = undefined }, panes = () => S.set.panes.split(',').filter(k => LEVELS.some(l => l[0] === k)).slice(0, 2), watching = k => panes().includes(k)
// Which parts show, and in what order. A part added in a later version shows up at the end.
export function chosen() { const [on, off] = [0, 1].map(i => (S.set.det.split('|')[i] ?? '').split(',').filter(k => PARTS[k])); return { on: [...on, ...Object.keys(PARTS).filter(k => !on.includes(k) && !off.includes(k))], off } }
// One census block, and its share of its precinct's votes
export const pieceOf = g => { const { L } = dr, t = L.bk?.got.get(L.bk.chunkOf(g)); if (!t) return null; const u = L.bk.of(g), at = (g - t.first) * 14, f0 = (L.bk.first[u] - t.first) * 14, sum = j => { let s = 0; for (let b = 0; b < L.bk.per[u]; b++) s += t.people[f0 + b * 14 + j]; return s }, v = [...t.people.subarray(at, at + 14)], all = sum(7), pop = sum(0); return { t, u, v, w: all ? v[7] / all : pop ? v[0] / pop : 1 / L.bk.per[u] } }
export const pviOf = (l, s = v => l.reduce((n, i) => n + v[i], 0)) => { const { L } = dr, A = L.u.votes['16_PRES'], B = L.u.votes['20_PRES']; return A && B ? pviText(lean([s(A[0]), s(A[1]), s(B[0]), s(B[1])])) : '\u2013' }
export const ground = l => { const { L } = dr, [lo, hi, avg, slope] = L.u.land; let a = 0, z = -1e9, b = 1e9, h = 0, s = 0; for (const i of l) { const w = L.u.area[i] || 1; a += w; h += avg[i] * w; s += slope[i] * w; if (hi[i] > z) z = hi[i]; if (lo[i] < b) b = lo[i] } return l.length ? [['Highest point', `${num(z)} ft`], ['Lowest point', `${num(b)} ft`], ['Average height', `${num(h / a)} ft`], ['Average slope', `${(s / a / 10).toFixed(1)}\u00B0`]] : [] }
function about(lv) {   // who and what one panel is about: its name, its totals, its precincts, and any rows of its own
  const { L, P } = dr, u = L.u, into = dr.current(), sum = l => a => { let s = 0; for (const i of l) s += a[i]; return s }, all = [...Array(L.n).keys()]   // add: totals of any lists with one number for each precinct
  if (lv === 'state') return { add: sum(all), head: STATES[L.st], l: [...Array(L.n).keys()], x: P.t.reduce((a, b) => ({ pop: a.pop + b.pop, dem: a.dem + b.dem, rep: a.rep + b.rep, all: a.all + b.all, vap: a.vap.map((v, i) => v + b.vap[i]), tot: a.tot.map((v, i) => v + b.tot[i]) })) }
  if (lv === 'block' && block >= 0) { const q = pieceOf(block); if (q) { const [vd, vr, vt] = votesOf(L, P.vote, P.shift), place = q.t.place[block - q.t.first]; return { add: a => a[q.u] * q.w, head: esc(dr.blockName(block)), l: [q.u], x: { pop: q.v[0], dem: vd[q.u] * q.w, rep: vr[q.u] * q.w, all: vt[q.u] * q.w, vap: q.v.slice(7), tot: q.v.slice(0, 7) }, own: `<tr><td>Census number<td class="long">${L.bk.id(block)}</tr>${place ? `<tr><td>Place<td>${esc(L.bk.places[place - 1].replace('~', ''))}</tr>` : ''}<tr><td>District<td>${esc(dr.title(P.of(q.u, block)))}</tr>` } } }
  if (lv === 'district' || lv === 'block' || seen < 0) { const l = []; for (let i = 0; i < L.n; i++) if (P.d[i] === into) l.push(i); return { add: a => P.sum(a, into), head: `District ${esc(dr.title(into))}`, l, x: P.t[into], k: into } }
  const q = lv === 'unit' && part !== undefined ? dr.partOf(seen, null, part) : null; if (q?.n) { const [vd, vr, vt] = votesOf(L, P.vote, P.shift), i = seen; return { add: a => a[i] * q.w, head: `Part of ${esc(dr.name(i))}`, l: [i], x: { pop: q.v[0], dem: vd[i] * q.w, rep: vr[i] * q.w, all: vt[i] * q.w, vap: q.v.slice(7), tot: q.v.slice(0, 7) }, own: row('District', esc(dr.title(q.k))) + row('Blocks', `${num(q.n)} of ${num(q.of)}`) } }
  const l = lv === 'county' ? L.byCounty[u.county[seen]] : [seen], [vd, vr, vt] = votesOf(L, P.vote, P.shift), s = a => l.reduce((n, i) => n + a[i], 0)
  return { add: sum(l), head: esc(lv === 'county' ? u.counties[u.county[seen]] : dr.name(seen)), l, x: { pop: s(u.pop[0]), dem: s(vd), rep: s(vr), all: s(vt), vap: u.vap.map(s), tot: u.pop.map(s) } }
}
const row = (n, v, more = '') => `<tr><td>${n}<td${more}>${v}</tr>`, groups = v => ['White', 'Hispanic', 'Black', 'Asian', 'Native', 'Pacific'].map((n, i) => row(n, pct(v[i + 1] / (v[0] || 1) * 100))).join('')
const MAKE = {   // each part: rows for the table at the top, or a section of its own
  off: ({ x, k }) => { if (!k) return null; const d = x.pop - dr.P.fair(k); return { rows: row('Off ideal', `${Math.round(d) ? (d > 0 ? '+' : '\u2212') + num(Math.abs(d)) : '0'} (${signed(x.off * 100, 2)}%)`, Math.abs(x.off) > dr.limit() / 2 ? ' class="warn"' : '') } },
  shape: ({ x, k }) => k && { rows: row(word('reock', 'Reock'), x.reock.toFixed(3)) + row(word('polsby', 'Polsby-Popper'), x.polsby.toFixed(3)) + row('Counties split', x.split) },
  pvi: ({ l, k, add }) => ({ rows: `<tr><td>${word('pvi', 'PVI')}<td>${pviOf(l, k ? add : undefined)}</tr>` }),
  votes: ({ x }) => {
    const { P } = dr, two = x.dem + x.rep, all = S.set.two === 'all' ? Math.max(x.all, two) : two, more = Math.round(x.all - two), p = v => pct(v / (all || 1) * 100)
    return { h: `${voteSaid(dr.L, P.vote)}${P.shift ? `, shifted ${lead(P.shift)}` : ''}`, html: `<div class="vb"><span style="width:${all ? x.dem / all * 100 : 50}%;background:${SHADE.D[1]}">${p(x.dem)}</span>${all > two + .5 ? `<span style="width:${(all - two) / all * 100}%;background:#6c6e74"></span>` : ''}<span class="r" style="background:${SHADE.R[1]}">${p(x.rep)}</span></div><div class="fine">${num(x.dem)} to ${num(x.rep)}${all === two ? ' (two-party)' : ''}${more > 0 ? `, ${num(more)} other` : ''}${recent(P.vote) ? '<br>Votes: Redistricting Data Hub' : ''}${howReal(dr.L, P.vote) ? `<br>${word('est', howReal(dr.L, P.vote) === 'estimate' ? 'Estimated by precinct' : 'Partly estimated by precinct')}` : ''}</div>` }
  },
  vap: ({ x }) => ({ h: 'Voting age, 2020', html: `<table>${groups(x.vap)}</table>` }),
  land: ({ l }) => ({ h: 'The land', html: `<table>${ground(l).map(([n, v]) => row(n, v)).join('')}</table>` }),
  all: ({ x }) => ({ h: 'Everyone, 2020', html: `<table>${groups(x.tot)}</table>` }),
  cvap: ({ add }) => { const c = dr.L.u.cvap; return c ? { h: `Citizens of voting age, ${dr.L.u.cv ?? '2020\u20132024'}`, html: `<table>${row('Citizens', num(add(c[0])))}${groups(c.map(add))}</table>` } : null },
  life: ({ add }) => {
    const { L, P } = dr, v = (k, o) => { const w = way(L, k, o ?? {}), n = w.value(w.need.map(add)); return n === null ? '\u2013' : n }, p = n => n === '\u2013' ? n : pct(n * 100), d = v('dense'), more = L.more ? row('Bachelor\u2019s degree or more', p(v('edu'))) + row('Middle household\u2019s income', v('inc') === '\u2013' ? '\u2013' : money(v('inc'))) : L.noMore ? '' : (L.asked ??= fetchMore(L).then(() => { if (dr.L === L && dr.P) info() }, () => { L.noMore = 1 }), row('Schooling and income', 'Loading'))
    return { h: 'Education, income and density', html: `<table>${more}${row('People per square mile', d === '\u2013' ? d : d < 10 ? d.toFixed(1) : num(d))}${row('Adults who voted', p(v('turnout', { vote: P.vote })), ` title="${esc(voteName(P.vote))}"`)}</table>` }
  },
}
function pane(lv, i, of) {
  const a = about(lv), parts = (short ? chosen().on.slice(0, 4) : chosen().on).map(k => MAKE[k]?.(a)).filter(Boolean); let out = `<table>${row('People', num(a.x.pop))}${a.own ?? ''}`, open = true
  for (const p of parts) { if (p.rows) { if (!open) { out += '<table>'; open = true } out += p.rows } else { if (open) { out += '</table>'; open = false } out += `<h3>${p.h}</h3>${p.html}` } } if (open) out += '</table>'
  return `<section><div class="lvl"><select data-lv="${i}" aria-label="${i ? 'Second panel shows' : 'Details for'}">${LEVELS.map(([v, t]) => `<option value="${v}" ${v === lv ? 'selected' : ''}>${t}</option>`).join('')}</select>${i ? `<button data-less aria-label="Close the second panel" title="Close the second panel">${icon('close')}</button>` : `<button data-parts aria-label="Choose what Details shows" title="Choose what shows here">${icon('settings')}</button>`}</div><h2>${a.head}</h2>${out}</section>${i === of - 1 && of < 2 ? '<button class="more2" data-more>Add a Second Panel</button>' : ''}`
}
let short = false; export const brief = v => { if (short !== v) { short = v; if (!v) info() } }   // while a map opens, only the parts at the top are worked out
let wrote = '', mine = null   // the panel as it was last written, and its first part, which is gone if anything else has written there since
export function info() { const el = $('info'); if (!dr.P || !el) return; const l = panes(); if (!l.length) l.push('district'); const h = l.map((lv, i) => pane(lv, i, l.length)).join(''); if (h === wrote && mine && el.firstChild === mine) return; el.innerHTML = wrote = h; mine = el.firstChild }
export function see(i, g, k) { seen = i; block = g; part = k; if (panes().some(k => k !== 'district' && k !== 'state')) info() }
const set = l => { S.set.panes = l.join(); keep(); info() }
$('info').addEventListener('change', e => { const i = e.target.dataset.lv; if (i === undefined || !dr.P) return; const l = panes(); l[+i] = e.target.value; set(l) })
$('info').addEventListener('click', e => { if (!dr.P) return; const b = e.target.closest('button'); if (!b) return; if ('more' in b.dataset) { const l = panes(); set([l[0], l[0] === 'unit' ? 'county' : 'unit']); $('info').querySelectorAll('section')[1]?.scrollIntoView({ block: 'nearest' }) } else if ('less' in b.dataset) set(panes().slice(0, 1)); else if ('parts' in b.dataset) pick() })
// Hide the numbers he never uses, and put the rest in order
export function pick(done) {
  const { on, off } = chosen(), l = [...on.map(k => [k, 1]), ...off.map(k => [k, 0])], d = dialog(`<h2>What Details shows</h2><p class="dim">Untick what you don\u2019t need, and move the rest where you like. Population always comes first.</p><ul class="order">${l.map(([k, v], i) => `<li data-k="${k}"><label class="tick"><input type="checkbox" ${v ? 'checked' : ''}>${PARTS[k]}</label><button data-up aria-label="Move ${PARTS[k]} up" ${i ? '' : 'disabled'}>\u25B2</button><button data-down aria-label="Move ${PARTS[k]} down" ${i < l.length - 1 ? '' : 'disabled'}>\u25BC</button></li>`).join('')}</ul><div class="row"><button class="go1" data-x>Done</button><button id="all">Show Everything</button></div>`)
  const list = d.querySelector('.order'), save = () => { const r = [...list.children].map(e => [e.dataset.k, e.querySelector('input').checked]); S.set.det = `${r.filter(x => x[1]).map(x => x[0])}|${r.filter(x => !x[1]).map(x => x[0])}`; keep(); if (dr.P) info(); [...list.children].forEach((e, i, a) => { e.querySelector('[data-up]').disabled = !i; e.querySelector('[data-down]').disabled = i === a.length - 1 }) }
  list.onchange = save; list.onclick = e => { const b = e.target.closest('button'), li = b?.closest('li'); if (!li) return; 'up' in b.dataset ? li.previousElementSibling?.before(li) : li.nextElementSibling?.after(li); save(); (b.disabled ? li.querySelector('button:not(:disabled)') : b)?.focus() }
  d.querySelector('#all').onclick = () => { S.set.det = `${Object.keys(PARTS)}|`; keep(); if (dr.P) info(); pick(done) }; if (done) d.addEventListener('close', done, { once: true })
}
