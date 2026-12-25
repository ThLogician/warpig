// How each precinct votes: the key, the card beside the pointer, and the one-tap view while exploring a state. Drawing uses the same key and card.
import { S, SHADE, lead, duo } from './model.js'
import { $, esc, num, open, say } from './ui.js'
import { land, votesOf, voteName, howReal, hasVote, pickVote, recent, aside, inOrder, gap } from './plan.js'
import { CREDIT, ROW, unlock } from './hub.js'
import { leanTone } from './looks.js'
import { shapeOf } from './shape.js'
import * as sm from './statemap.js'
export const NOBODY = '#8b8a86'   // nobody voted here
const H = $('hover'), K = $('key')
export const ramp = f => `<i style="background:linear-gradient(90deg,${[...Array(17)].map((_, i) => f(i / 16)).join()})"></i>`
export const scale = (head, more, f, marks) => `<b>${head}</b><small>${more}</small>${ramp(f)}<span>${marks.map(m => `<u>${m}</u>`).join('')}</span>`
export const leanKey = (v, L) => scale('Precinct lean', `${voteName(v)}${L && howReal(L, v) ? `, ${howReal(L, v)}` : ''} \u25BE`, x => leanTone(x * 160 - 80), [`${duo.R[0]} +80`, `${duo.R[0]} +40`, 'Even', `${duo.D[0]} +40`, `${duo.D[0]} +80`])
export function key(html, go) { K.hidden = !html; if (html && K.innerHTML !== html) K.innerHTML = html; K.onclick = go ?? null; K.disabled = !go }
// One precinct or block: who won it and by how much, and who lives there
export function card({ name, sub, d, r, all, pop, va, more }, p) {
  const t = S.set.two === 'all' ? Math.max(all ?? 0, d + r) : d + r, m = gap(d, r, all), bar = (n, v, c) => `<div class="bar" style="background:linear-gradient(90deg,${SHADE[c]?.[1] ?? '#6c6e74'} ${v / t * 100}%,${SHADE[c]?.[3] ?? '#8a8a92'}66 0)"><span>${n}</span><span>${(v / t * 100).toFixed(1)}%</span></div>`
  H.innerHTML = `<b>${esc(name)}</b><span class="m ${m > 0 ? 'D' : m < 0 ? 'R' : ''}">${t >= .5 ? lead(m) : 'No votes here'}</span><em style="font-style:normal">${sub}${t >= .5 ? `, ${num(t)} ${Math.round(t) === 1 ? 'vote' : 'votes'}` : ''}</em>${t >= .5 ? d >= r ? bar(duo.D[1], d, 'D') + bar(duo.R[1], r, 'R') : bar(duo.R[1], r, 'R') + bar(duo.D[1], d, 'D') : ''}${t - d - r > .5 ? bar('Others', t - d - r, 'I') : ''}<em>${num(pop)} ${pop === 1 ? 'person' : 'people'}, ${num(va)} of voting age${more ? `<br>${more}` : ''}</em>`
  H.hidden = false; H.className = ''; const b = $('map').getBoundingClientRect(), w = H.offsetWidth, h = H.offsetHeight, x = b.left + p.x, y = b.top + p.y
  H.style.left = `${Math.max(4, x + 16 + w > innerWidth ? x - w - 14 : x + 16)}px`; H.style.top = `${Math.max(4, Math.min(y + 16, innerHeight - h - 6))}px`
}
export const uncard = () => { H.hidden = true; H.className = '' }
let ringed = -1
const shape = (L, i) => { if (i < L.n) return L.shape(i); const g = i - L.n, t = L.bk?.got.get(L.bk.chunkOf(g)); return t ? shapeOf(t, g - t.first) : [] }
export function ring(L, i, at) { if (i === ringed) return; ringed = i; sm.set('spot', i < 0 ? null : { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: at ?? shape(L, i) } }) }   // a thin outline around whatever is under the pointer: a precinct, a block, or the whole county or city a tap would fill

// ---- while exploring ----
let on = null, vote = ''
export const showing = () => !!on
const paint = () => { const { L } = on, [d, r, all] = votesOf(L, vote, 0); for (let i = 0; i < L.n; i++) { const c = d[i] + r[i] > 0 ? leanTone(gap(d[i], r[i], all[i])) : NOBODY; sm.map.setFeatureState({ source: 'units', sourceLayer: 'p', id: i }, { c }); sm.stain('p', i, c) } key(leanKey(vote, L), () => open(K, votes(L, vote, v => { vote = v; paint() }, async () => { const v = await unlock(L); if (v && on?.L === L) { vote = v; paint() } }))); sm.thank(recent(vote) ? CREDIT.map : '') }
export const votes = (L, now, go, more) => { const all = Object.keys(L.u.votes).filter(k => more || !recent(k)); return [...(more && !L.newer ? [{ t: ROW, go: more }] : []), ...inOrder(all).map(k => ({ t: voteName(k), s: howReal(L, k), on: k === now, go: () => go(k) }))] }
const away1 = () => { if (on) away() }; addEventListener('tall', () => { if (on) paint() }); export const again = () => { if (on) paint() }
export async function explore(yes = !on) {
  sm.map?.off('movestart', away1); $('mLean').setAttribute('aria-pressed', !!yes); if (!yes) { if (on) { on = null; key(); uncard(); ring(null, -1); sm.see('units', false); sm.edge('fine', false); sm.fills(true); sm.strong(false); sm.bare3(); sm.thank('') } return }
  const st = S.st; let L; try { L = await land(st) } catch { $('mLean').setAttribute('aria-pressed', false); return say('That needs the internet the first time') } if (S.st !== st || S.draw) return
  sm.ground(st); on = { L }; if (!hasVote(L, vote)) vote = ['24_PRES', '20_PRES'].find(k => L.u.votes[k]) ?? pickVote(L); paint(); sm.fills(false); sm.strong(true); sm.see('units', true); sm.edge('fine', true); sm.map.on('movestart', away1)   // the card belongs to a spot, so it goes when the map moves
}
export function under(p) {   // the card for this spot, or nothing off the edge of the state
  const { L } = on, q = sm.map.unproject([p.x, p.y]), i = sm.building(p)?.u ?? L.find(q.lng, q.lat); ring(L, i); if (i < 0) return uncard(); const [d, r, all] = votesOf(L, vote, 0)
  card({ name: `${L.u.names[i] || L.u.ids[i]}, ${L.u.counties[L.u.county[i]]}`, sub: `${voteName(vote)}${aside(L, i, vote)}`, d: d[i], r: r[i], all: all[i], pop: L.u.pop[0][i], va: L.u.vap[0][i] }, p)
}
export const away = () => { ring(null, -1); uncard() }
