// His own district maps, put together on the national map. Each one is boiled down once to its outlines and votes and kept, so next time it opens at once.
import { S, STATES, maps, bits, LAST } from './model.js'
import { drawn, start, store, everyone, tally } from './results.js'
import { esc, dialog, say } from './ui.js'
import { paint, go, leaveDraw, fetchMine } from './app.js'
export const BY = [['20_PRES', '2020 President'], ['16_PRES', '2016 President'], ['16-20_COMP', '2016\u20132020 blend'], ['08_PRES', '2008 President']]
const MADE = 1, key = id => `sum|${id}`
// Fewer points on every border, the same on both sides of it, so neighbors still meet
function slim(t, far) {
  const off = [0], x = [], y = [], nA = t.right.length
  for (let a = 0; a < nA; a++) {
    const s = t.off[a], e = t.off[a + 1] - 1; if (!t.live[a]) { off.push(x.length); continue } const keep = new Uint8Array(e - s + 1); keep[0] = keep[e - s] = 1; const st = [[s, e]]
    if (t.x[s] === t.x[e] && t.y[s] === t.y[e]) { let b = s, d = -1; for (let i = s; i <= e; i++) { const q = (t.x[i] - t.x[s]) ** 2 + (t.y[i] - t.y[s]) ** 2; if (q > d) { d = q; b = i } } keep[b - s] = 1; st.pop(); st.push([s, b], [b, e]); if (e - s > 3) { keep[(b - s) >> 1] = 1; keep[(b + e - 2 * s) >> 1] = 1 } }
    while (st.length) { const [p, q] = st.pop(); if (q - p < 2) continue; const dx = t.x[q] - t.x[p], dy = t.y[q] - t.y[p], l = Math.hypot(dx, dy) || 1; let b = -1, d = far; for (let i = p + 1; i < q; i++) { const z = Math.abs((t.x[i] - t.x[p]) * dy - (t.y[i] - t.y[p]) * dx) / l; if (z > d) { d = z; b = i } } if (b > 0) { keep[b - s] = 1; st.push([p, b], [b, q]) } }
    for (let i = s; i <= e; i++) if (keep[i - s]) { x.push(t.x[i]); y.push(t.y[i]) } off.push(x.length)
  }
  return { n: t.n, face: t.face, ring: t.ring, ref: t.ref, right: t.right, left: t.left, off: Int32Array.from(off), x: Int32Array.from(x), y: Int32Array.from(y) }
}
const pack = g => g.map(p => p.map(r => { const o = []; let a = 0, b = 0; for (const [X, Y] of r) { const u = Math.round(X * 1e4), v = Math.round(Y * 1e4); o.push(u - a, v - b); a = u; b = v } return o })), unpack = g => g.map(p => p.map(r => { const o = []; let a = 0, b = 0; for (let i = 0; i < r.length; i += 2) o.push([(a += r[i]) / 1e4, (b += r[i + 1]) / 1e4]); return o }))
const open1 = q => { q.geo ??= { type: 'FeatureCollection', features: q.g.map((g, i) => ({ type: 'Feature', id: i + 1, properties: { d: i + 1 }, geometry: { type: 'MultiPolygon', coordinates: unpack(g) } })) }; return q }
async function boil(m) {
  const [{ land, Plan, unrle, recut, votesOf, hasVote }, { trace, shapeOf }] = await Promise.all([import('./plan.js'), import('./shape.js')]), L = await land(m.st), d = unrle(m.a), P = new Plan(L, m.n, d, m.seats); if (m.b) await recut(P, m.b).catch(() => { for (const u of [...P.split.keys()]) P.close(u) })
  const v = {}; for (const [k] of BY) if (hasVote(L, k)) { const t = votesOf(L, k, 0).map(a => P.tally(a)); v[k] = Array.from({ length: m.n }, (_, i) => t.map(a => Math.round(a[i + 1]))) }
  const t = slim(trace(L.t, u => d[u] - 1, m.n), 110); return { id: m.id, z: MADE, t: m.updated, st: m.st, name: m.name, n: m.n, names: m.names ?? {}, seats: m.seats, v, g: Array.from({ length: m.n }, (_, k) => pack(shapeOf(t, k))) }
}
export async function sum(m) { let q = await bits.get(key(m.id)).catch(() => null); if (!q || q.t !== m.updated || q.z !== MADE) { q = await boil(m); bits.put(key(m.id), q).catch(() => 0) } q.name = m.name; q.names = m.names ?? {}; return open1(q) }
// Everything one collection needs. A drawing he deleted drops out, and one that can't be opened offline shows the real results until it can
export async function gather(c) {
  const l = Object.entries(c.m ?? {}); let i = 0, slow = performance.now(), told = false, lost = false
  for (const [st, id] of l) { i++; const m = await maps.one(id).catch(() => null); if (!m || m.st !== st) { delete c.m[st]; lost = true; continue } if (drawn.get(id)?.t === m.updated) continue; if (performance.now() - slow > 500) { say(`Putting your maps together, ${STATES[st]}, ${i} of ${l.length}`, true); told = true } try { drawn.set(id, await sum(m)) } catch { const q = await bits.get(key(id)).catch(() => null); if (q) drawn.set(id, open1(q)); else say(`${STATES[st]} needs the internet the first time`) } }
  if (told) say('Ready'); if (lost) store()
}
export const forget = id => { drawn.delete(id); return bits.del(key(id)).catch(() => 0) }

// ---- choosing them ----
const mineBy = async () => { const o = {}; for (const m of (await maps.all().catch(() => [])).filter(m => m.level === 'congress' && !m.ch)) (o[m.st] ??= []).push(m); return o }
export async function together(ids) {   // from My Maps: the ones he ticked
  const all = (await maps.all()).filter(m => ids.includes(m.id)), fit = all.filter(m => m.level === 'congress'), m = {}; for (const x of fit) m[x.st] ??= x.id   // two for one state: the one he worked on last
  if (!fit.length) { say('Only maps of House districts can go together on the national map'); return false }
  if (S.draw) await leaveDraw(); if (S.st) await go(null); const c = await start({ k: 'H', y: LAST }, 'My district maps'); c.m = m; c.v = '20_PRES'; S.edit = null; S.set.national = 'districts'; store(); await fetchMine(); await paint(); const left = all.length - Object.keys(m).length; say(`${Object.keys(m).length} of your maps, and ${LAST} results everywhere else${left ? `. ${left} left out` : ''}`); return true
}
export async function choose() {
  const c = S.chart?.m ? S.chart : { name: 'My district maps', y: LAST }, by = await mineBy(), l = Object.keys(by).sort((a, b) => STATES[a].localeCompare(STATES[b])), d = dialog(`<h2>${esc(c.name)}</h2><p class="dim">Pick one of your House maps for each state. The rest of the country shows the ${c.y} results.</p>${l.length ? `<div class="picks">${l.map(s => `<label>${STATES[s]}<select data-st="${s}"><option value="">${c.y} results</option>${by[s].map(m => `<option value="${m.id}" ${c.m?.[s] === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`).join('')}</div>` : '<p>You haven\u2019t drawn a House map yet. Open a state and choose Draw Districts, and it will be listed here.</p>'}<label>Color their districts by<select id="cv">${BY.map(([k, n]) => `<option value="${k}" ${k === (c.v ?? '20_PRES') ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="tick"><input type="checkbox" id="co" ${c.o ? 'checked' : ''}>Leave out every other state</label><div class="row"><button class="go1" id="ok">Done</button><button data-x>Cancel</button></div>`)
  d.querySelector('#ok').onclick = async () => {
    const m = {}, v = d.querySelector('#cv').value, o = d.querySelector('#co').checked ? 1 : 0; for (const e of d.querySelectorAll('[data-st]')) if (e.value) m[e.dataset.st] = e.value; d.close(); if (c === S.chart) { Object.assign(c, { m, v, o }); store(); return paint() }
    if (!Object.keys(m).length) return say('Pick at least one of your maps'); if (await together(Object.values(m))) { Object.assign(S.chart, { v, o }); store(); await paint() }
  }
}
// What the panel says beside the national map
export function row(c) {
  const l = Object.keys(c.m ?? {}).filter(s => drawn.has(c.m[s])).sort((a, b) => STATES[a].localeCompare(STATES[b])); if (!c.m) return ''; const t = tally(everyone(l)), n = p => (t.by[p] ?? []).reduce((a, b) => a + b, 0)
  return `<div class="mine"><p>${l.length ? `From your maps: ${l.length > 6 ? `${l.length} states` : l.map(s => STATES[s]).join(', ')}. ${n('D')} Democratic and ${n('R')} Republican seats, by ${BY.find(b => b[0] === (c.v ?? '20_PRES'))[1]} votes.` : 'None of your maps is in this one yet.'}</p><button data-atlas>Choose Maps\u2026</button></div>`
}
