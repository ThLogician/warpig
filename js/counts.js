// Population numbers on the map, at four levels. Counties and places have a small file of their own, precincts come with the state, and blocks from the map worker.
import { S, load } from './model.js'
import { num, say } from './ui.js'
import { land } from './plan.js'
import * as sm from './statemap.js'
export const LEVELS = [['popC', 'Counties'], ['popT', 'Cities and Towns'], ['popP', 'Precincts'], ['popB', 'Census Blocks']]
const fit = (px, degrees) => Math.log2(px * 360 / 512 / (degrees || 1e-6)), point = (k, x, y, n, z, s, t) => ({ type: 'Feature', properties: { k, n: num(n), z, s, ...(t ? { t } : {}) }, geometry: { type: 'Point', coordinates: [x, y] } })
let shown = '', turn = 0
export async function fill(st) {
  const want = [st, S.set.popC, S.set.popT, S.set.popP].join(); if (want === shown) return; shown = want; const me = ++turn, f = []
  try {
    if (S.set.popC || S.set.popT) {
      const p = await load(`data/people/${st}.json`), same = new Set(S.set.popC ? p.c.map(c => c[0].replace(/ City$/, '') + c[3]) : [])
      if (S.set.popC) for (const [t, x, y, n] of p.c) f.push(point('C', x / 1e4, y / 1e4, n, 0, -n, t))
      if (S.set.popT) { let i = 0; const z = sm.homeZoom(); for (const [t, x, y, n, plain] of p.t) { if (same.has(t + n)) continue; i++; f.push(point('T', x / 1e4, y / 1e4, n, z - .6 + Math.max(0, Math.log2(i / 14)) * .72 + (plain ? .5 : 0), -n, t)) } }   // the biggest first, then the rest as he comes closer
    }
    if (S.set.popP) { const L = await land(st), c = Math.cos(L.at(0)[1] * Math.PI / 180); for (let i = 0; i < L.n; i++) { const n = Math.max(0, L.u.pop[0][i]), [x, y] = L.at(i), t = num(n); f.push(point('P', x, y, n, fit(t.length * 7 + 8, Math.sqrt((L.u.area[i] || 1) / 1e8 / c) * .95), -n)) } }
  } catch { shown = ''; return say('Population numbers need the internet the first time') }
  if (me === turn) sm.set('pop', { type: 'FeatureCollection', features: f })
}
// A word about where a level shows up, if it wouldn't be on screen yet
export function hint(k) { const z = sm.map?.getZoom() ?? 0; if (S.set[k] && (k === 'popB' && z < 13.4 || k === 'popP' && z < sm.homeZoom() + 1.5)) say(`${k === 'popB' ? 'Block' : 'Precinct'} numbers appear as you zoom in`) }
