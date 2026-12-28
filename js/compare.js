// This map beside up to four others: ratings, seats, whose land changed hands, and where everyone went.
import { maps, duo } from './model.js'
import { esc, num, pct, save, say, word } from './ui.js'
import * as sm from './statemap.js'
import * as dr from './draw.js'
import { Plan, unrle, edges, recut } from './plan.js'
import { flow, towns } from './rules.js'
import * as Score from './scores.js'
import { startDraw } from './app.js'
import { light } from './looks.js'
const INK = ['#d9a066', '#4fb6c9', '#c98be8', '#93c45c'], MOST = 4
let others = [], on = 0, faded = false, mine = []
export const list = () => others, reset = () => { others = []; on = 0; if (faded) shade(false); sm.set('other') }
export const ready = async () => { mine = (await maps.all().catch(() => [])).filter(m => !m.ch || m.medal) }
const official = v => dr.officials(dr.L.u).find(x => x[0] === v)[1]
async function fetch1(v) {   // o: one of the real maps. m: one of his own
  const { L, P } = dr, k = v.slice(2); let a, b, n, name, names
  if (v[0] === 'o') { const x = await dr.official(k), l = L.u.maps[k + 'Names']; if (l) names = Object.fromEntries(l.map((x, i) => [i + 1, x])); a = unrle(x?.a ?? L.u.maps[k]); b = x?.b; name = official(k) } else { const m = await maps.one(k); if (!m) return null; a = unrle(m.a); b = m.b; n = m.n; name = m.name; names = m.names }
  const plan = new Plan(L, n ?? Math.max(...a), a, null, dr.straight()); if (b) await recut(plan, b).catch(() => { for (const u of [...plan.split.keys()]) plan.close(u) }); plan.vote = P.vote; plan.shift = P.shift; plan.count(); return { v, name, plan, names }
}
export async function add(v) { if (others.length >= MOST || others.some(o => o.v === v)) return; const me = dr.M, o = await fetch1(v); if (!o || me !== dr.M) return; others.push(o); on = others.length - 1; lines() }
export function drop(i) { others.splice(i, 1); if (on >= i) on = Math.max(0, on - 1); if (!others.length && faded) shade(false); lines() }
const lines = () => { sm.set('other', others[on] ? edges(others[on].plan) : null); if (faded) shade(true) }
// Land that would be in a different district stands out, and the rest fades
function shade(v) {
  faded = v && !!others[on]; const q = others[on]?.plan; if (!faded) return dr.dim(null); const { P } = dr; let to = flow(P, q).to
  dr.dim((k, i, g) => to[g >= 0 ? q.of(i, g) : q.d[i]] !== k, () => { to = flow(P, q).to })
}
export const rows = () => [{ t: 'Compare Maps', s: others.length ? `${others.length + 1} maps` : '', go: () => dr.setView('compare') }, ...others.map((o, i) => ({ t: `Lines of \u201C${o.name}\u201D`, on: on === i, cut: !i, go: () => { on = i; lines(); again() } })), ...(others.length ? [{ t: 'Shade Land That Changed', on: faded, cut: true, go: () => { shade(!faded); again() } }, { t: 'Stop Comparing', go: () => { reset(); dr.setView('map') } }] : [])]
const again = () => { if (dr.viewing() === 'compare') dr.setView('compare') }
// Everything the table shows for one map
function sum(p) {
  const t = p.t.slice(1), s = p.scores(), sp = p.splits(), mean = f => t.reduce((a, x) => a + f(x), 0) / t.length, w = p.statewide().v, all = t.every(x => x.dem + x.rep), q = all ? Score.partisan(w, t.map(x => x.dem / (x.dem + x.rep))) : null, gap = q?.efficiencyGap
  return { s, rows: [[`${duo.D[1]} seats`, t.filter(x => x.m > 0).length], [`${duo.R[1]} seats`, t.filter(x => x.m < 0).length], ['Seats within 5 points', t.filter(x => Math.abs(x.m) < 5).length], [word('egap', 'Efficiency gap'), gap === undefined || !isFinite(gap) ? '\u2013' : Math.abs(gap) < .0005 ? 'even' : `${duo[gap > 0 ? 'R' : 'D'][0]} +${(Math.abs(gap) * 100).toFixed(1)}`], [word('reock', 'Average Reock'), mean(x => x.reock).toFixed(3)], [word('polsby', 'Average Polsby-Popper'), mean(x => x.polsby).toFixed(3)], ['Counties split', `${sp.n} (${sp.pieces} pieces)`], ...(dr.L.u.cities.length ? [['Cities and towns split', towns(p).n]] : []), ['Precincts split', p.split.size], ['Population range', pct(p.check().range * 100, 2)]] }
}
export function html() {
  const { L, P, M } = dr, mineToo = mine.filter(m => m.st === L.st && m.id !== M.id), taken = new Set(others.map(o => o.v)), opt = (v, t) => taken.has(v) ? '' : `<option value="${esc(v)}">${esc(t)}</option>`, real = dr.officials(L.u).filter(x => x[2] === M.level || M.level === 'other')
  for (const o of others) if (o.plan.vote !== P.vote || o.plan.shift !== P.shift) { o.plan.vote = P.vote; o.plan.shift = P.shift; o.plan.count() }
  const ink = light() ? '#1b1c22' : '#fff', pickOne = others.length < MOST ? `<select id="cmp" aria-label="Add a map to compare"><option value="">${others.length ? 'Add another map\u2026' : 'Choose a map\u2026'}</option>${real.length ? `<optgroup label="Real maps">${real.map(x => opt('o:' + x[0], x[1])).join('')}</optgroup>` : ''}${mineToo.length ? `<optgroup label="My maps">${mineToo.map(m => opt('m:' + m.id, m.name)).join('')}</optgroup>` : ''}</select>` : ''
  const chips = `<div class="chips"><span class="cp"><i style="background:${ink}"></i>${esc(M.name)}</span>${others.map((o, i) => `<span class="cp"><i style="background:${INK[i]}"></i>${esc(o.name)}<button data-drop="${i}" aria-label="Remove ${esc(o.name)}" title="Remove">\u2715</button></span>`).join('')}${pickOne}</div>`
  if (!others.length) return `<h2>Compare</h2>${chips}<p>Put this map beside up to four others. Their lines can show on the map as a dashed white outline.</p>`
  const all = [{ name: 'This map', plan: P }, ...others], S1 = all.map(o => sum(o.plan)), best = k => { const l = S1.map(x => x.s?.[k] ?? -1), m = Math.max(...l); return l.map(v => m > 0 && v === m && l.filter(x => x === m).length < l.length) }, o = others[on], f = flow(P, o.plan), away = others.map(x => { const { stay } = flow(P, x.plan); return `${num(P.total - stay)} (${pct((P.total - stay) / P.total * 100)})` })
  const old = f.share.map((r, k) => { if (!k || !o.plan.t[k].pop) return ''; const l = [...r].map((v, j) => [v, j]).filter(x => x[0]).sort((x, y) => y[0] - x[0]); return `<tr><td>${esc(o.names?.[k] ?? k)}<td>${pct(l[0][0] / o.plan.t[k].pop * 100, 0)}<td style="text-align:left;white-space:normal">${l.slice(0, 6).map(([v, j]) => `${esc(dr.title(j))}: ${pct(v / o.plan.t[k].pop * 100, 0)}`).join(', ')}</tr>` }).join('')
  return `<h2>Compare</h2>${chips}<div class="cmpgrid${others.length > 1 ? ' many' : ''}"><div>${dr.radar([...others.map((x, i) => ({ s: S1[i + 1].s, c: INK[i], f: 'none' })), { s: S1[0].s, c: 'var(--ink)', f: 'var(--haze)' }])}</div><div class="scroll"><table class="cmp"><tr><th>${all.map(x => `<th>${esc(x.name)}`).join('')}</tr>${Object.entries(dr.NAMES).map(([k, n]) => { const b = best(k); return `<tr><td>${word(k, n)}${S1.map((x, i) => `<td${b[i] ? ' class="best"' : ''}>${x.s?.[k] ?? '\u2013'}`).join('')}</tr>` }).join('')}${S1[0].rows.map(([n], j) => `<tr><td>${n}${S1.map(x => `<td>${x.rows[j][1]}`).join('')}</tr>`).join('')}<tr><td>People in a different district<td>\u2013${away.map(v => `<td>${v}`).join('')}</tr></table></div></div>
<div class="line"><label>On the map, show the lines of<select id="cmpon">${others.map((x, i) => `<option value="${i}" ${i === on ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><label class="tick"><input type="checkbox" id="cmpfade" ${faded ? 'checked' : ''}>Shade land that changed</label>${o.v[0] === 'm' ? '<button data-c="swap" title="Draw on that map, and compare it with this one">Swap</button>' : ''}<button data-c="map">See the Map</button></div>
<div class="top" style="margin-top:18px"><h3>Where the people of \u201C${esc(o.name)}\u201D went</h3><button data-c="moved">Save as CSV</button></div><div class="scroll"><table><tr><th>Old district<th>Kept together<th style="text-align:left">Now in</tr>${old}</table></div>`
}
async function swap() {   // draw on the other map, and compare it with this one
  const o = others[on], rec = await maps.one(o.v.slice(2)); if (!rec) return; const me = 'm:' + dr.M.id, rest = others.filter(x => x !== o).map(x => x.v); await dr.stored(); await startDraw({ map: rec, kept: true }); if (dr.M !== rec) return; await ready(); await add(me); for (const v of rest) await add(v); on = 0; lines(); dr.setView('compare'); say(`Now drawing \u201C${rec.name}\u201D`)
}
function moved() {   // who went where, as a table for a spreadsheet
  const { P, M } = dr, o = others[on], q = o.plan, { share, to } = flow(P, q), c = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v, r = ['Old district,New district,People,Share of old district %,Share of new district %,Moved']
  share.forEach((l, k) => l.forEach((v, j) => { if (v) r.push([k ? c(o.names?.[k] ?? k) : 'none', j ? c(dr.title(j)) : 'none', v, q.t[k].pop ? (v / q.t[k].pop * 100).toFixed(2) : '', P.t[j].pop ? (v / P.t[j].pop * 100).toFixed(2) : '', to[k] === j ? 'no' : 'yes'].join()) })); save(`${o.name} to ${M.name}.csv`, r.join('\n') + '\n', 'text/csv')
}
export async function change(e) { const t = e.target; if (t.id === 'cmp' && t.value) { say('Opening it', true); await add(t.value); say('Ready'); again() } if (t.id === 'cmpon') { on = +t.value; lines(); again() } if (t.id === 'cmpfade') shade(t.checked) }
export function click(e) { const d = e.target.closest('[data-drop]'), c = e.target.closest('[data-c]')?.dataset.c; if (d) { drop(+d.dataset.drop); again() } if (c) ({ swap, moved, map: () => dr.setView('map') })[c]() }

