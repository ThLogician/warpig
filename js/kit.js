// Drawing extras that open now and then: vote blends, landmarks, an outside file on top, the dot map and earlier versions.
import { versions } from './model.js'
import { $, esc, num, dialog, say } from './ui.js'
import * as sm from './statemap.js'
import * as dr from './draw.js'
import { voteName, unrle, recent, inOrder } from './plan.js'
import { startDraw } from './app.js'
const close = '<button data-x>Close</button>'

// ---- a blend of elections ----
export function blend() {
  const { L, P } = dr, all = inOrder(Object.keys(L.u.votes).filter(k => !k.endsWith('_COMP') && (!dr.M.ch || !recent(k)))), on = new Set(P.vote.startsWith('mix:') ? P.vote.slice(4).split('+') : all.filter(k => /_PRES$/.test(k)).slice(0, 2))
  const d = dialog(`<h2>Build a blend</h2><p class="dim">One race can be skewed by its candidates. A blend averages several, and each counts the same no matter how many people voted.</p><div style="columns:2 220px">${all.map(k => `<label style="display:flex;align-items:center;gap:10px;min-height:44px;margin:0;color:var(--ink)"><input type="checkbox" value="${k}" ${on.has(k) ? 'checked' : ''}>${voteName(k)}</label>`).join('')}</div><div class="row"><button class="go1" id="k">Use This Blend</button><button data-x>Cancel</button></div>`)
  const list = () => [...d.querySelectorAll('input:checked')].map(x => x.value), k = d.querySelector('#k'), look = () => { k.disabled = list().length < 2 }; d.onchange = look; look()
  k.onclick = () => { dr.setVote('mix:' + list().join('+')); d.close(); d.onchange = null; say(`Votes: ${voteName(dr.P.vote)}`) }
}

// ---- landmarks and an outside file, saved with the map ----
export function marks() {
  const M = dr.M, p = M.pins ?? []; sm.set('pins', p.length ? { type: 'FeatureCollection', features: p.map(q => ({ type: 'Feature', properties: { i: 'p:' + q.t }, geometry: { type: 'Point', coordinates: [q.x, q.y] } })) } : null); sm.set('over', M.over?.geo ?? null)
}
export function pin({ lng, lat }) {
  const d = dialog('<h2>Add a landmark</h2><label>Name<input id="v" maxlength="40" autofocus></label><div class="row"><button class="go1" id="k">Add</button><button data-x>Cancel</button></div>'), go = () => { const t = d.querySelector('#v').value.trim(); if (!t) return; (dr.M.pins ??= []).push({ t, x: +lng.toFixed(5), y: +lat.toFixed(5) }); d.close(); marks(); dr.soon() }
  d.querySelector('#k').onclick = go; d.querySelector('#v').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go() } }
}
export function pins() {
  const M = dr.M, l = M.pins ?? [], d = dialog(`<h2>Landmarks</h2>${l.length ? l.map((q, i) => `<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><button data-go="${i}" style="flex:1;text-align:left">${esc(q.t)}</button><button data-del="${i}" aria-label="Remove ${esc(q.t)}">\u2715</button></div>`).join('') : '<p>None yet. Press and hold the map, or right-click it, and choose Add a Landmark Here.</p>'}<div class="row">${close}</div>`)
  d.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { const q = l[+b.dataset.go]; d.close(); sm.map.easeTo({ center: [q.x, q.y], zoom: Math.max(9.5, sm.map.getZoom()), duration: 700 }) } })
  d.querySelectorAll('[data-del]').forEach(b => { b.onclick = () => { l.splice(+b.dataset.del, 1); marks(); dr.soon(); pins() } })
}
export function over() {
  const M = dr.M; if (M.over) { delete M.over; marks(); dr.soon(); return }
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.geojson,.json'; i.onchange = async () => {
    const f = i.files[0]; if (!f) return
    try {
      const j = JSON.parse(await f.text()), l = (j.features ?? [j]).filter(x => /Line|Polygon/.test(x.geometry?.type)); if (!l.length) throw Error('It has no lines or shapes in it.')
      const cut = c => typeof c[0] === 'number' ? [+(+c[0]).toFixed(5), +(+c[1]).toFixed(5)] : c.map(cut), geo = { type: 'FeatureCollection', features: l.map(x => ({ type: 'Feature', properties: {}, geometry: { type: x.geometry.type, coordinates: cut(x.geometry.coordinates) } })) }, first = JSON.stringify(geo)
      if (!/\[-?1?\d?\d(\.\d+)?,-?\d?\d(\.\d+)?\]/.test(first)) throw Error('Its points aren\u2019t in longitude and latitude.'); M.over = { name: f.name.replace(/\.[^.]*$/, '').slice(0, 40), geo }; marks(); if (first.length < 3e6) dr.soon(); say(`Showing ${M.over.name}`)
    } catch (e) { dialog(`<h2>That file didn\u2019t open</h2><p>${esc(e instanceof SyntaxError ? 'It isn\u2019t a GeoJSON file.' : e.message)}</p><div class="row">${close}</div>`) }
  }; i.click()
}

// ---- the dot map: people placed at random inside their precinct ----
const KEY = [['White', '#d8d2c2'], ['Hispanic', '#e8a33c'], ['Black', '#35b8a4'], ['Asian', '#c58be0'], ['Native and Pacific', '#e5df55']]
export function dots(on) {
  if (!on) { sm.set('dots'); sm.faint(false); return }
  const { L } = dr, u = L.u, per = [100, 200, 500, 1000].find(n => L.total / n < 1e5) ?? 2000, out = [], spare = [0, 0, 0, 0, 0]
  const inside = (p, x, y) => { let h = false; for (const q of p) for (const r of q) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) h = !h; return h }
  for (let i = 0; i < L.n; i++) {
    const s = L.shape(i); if (!s.length) continue; const [x0, y0, x1, y1] = L.box(i)
    const g = [u.pop[1][i], u.pop[2][i], u.pop[3][i], u.pop[4][i], u.pop[5][i] + u.pop[6][i]], sum = g.reduce((a, b) => a + b, 0) || 1, k = u.pop[0][i] / sum / per   // people who marked two groups count in both, so scale back to the real total
    for (let j = 0; j < 5; j++) { spare[j] += g[j] * k; let n = Math.floor(spare[j]); spare[j] -= n; while (n-- > 0) { let x, y, t = 0; do { x = x0 + Math.random() * (x1 - x0); y = y0 + Math.random() * (y1 - y0) } while (!inside(s, x, y) && ++t < 60); if (t < 60) out.push({ type: 'Feature', properties: { g: j + 1 }, geometry: { type: 'Point', coordinates: [+x.toFixed(5), +y.toFixed(5)] } }) } }
  }
  sm.set('dots', { type: 'FeatureCollection', features: out }); sm.faint(true)
  const k = $('dotkey'); if (k) k.innerHTML = `One dot is ${per} people.<br>${KEY.map(([n, c]) => `<span style="white-space:nowrap;margin-right:10px"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c};margin-right:5px"></i>${n}</span>`).join('')}`
}

// ---- earlier versions ----
export async function past() {
  const { M, P, L } = dr, l = (await versions.all(M.id).catch(() => [])).filter(v => v.n === M.n), day = t => new Date(t).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const same = (r, o, k) => { const x = r ? unrle(r) : null; return o ? o.d.every((v, b) => v === (x ? x[b] : k)) : !x }, far = v => { const a = unrle(v.a); let n = 0; for (let i = 0; i < L.n; i++) n += P.mark[i] || v.b?.[i] ? !same(v.b?.[i], P.split.get(i), a[i]) : a[i] !== P.d[i]; return n }
  const d = dialog(`<h2>Earlier versions</h2>${l.length ? l.map((v, i) => { const n = far(v); return `<button data-v="${i}" ${n ? '' : 'disabled'} style="display:flex;width:100%;justify-content:space-between;gap:16px;align-items:center;margin:4px 0"><span>${day(v.t)}</span><span class="dim">${n ? `${num(n)} ${n === 1 ? 'precinct differs' : 'precincts differ'}` : 'same as now'}</span></button>` }).join('') : '<p>Nothing yet. WarPig keeps one copy for each day you work on a map.</p>'}<p class="dim">Choosing one opens it as a new map. This map stays as it is.</p><div class="row">${close}</div>`)
  d.querySelectorAll('[data-v]').forEach(b => { b.onclick = async () => { const v = l[+b.dataset.v]; d.close(); await startDraw({ keep: true, map: { ...JSON.parse(JSON.stringify(M)), id: Math.random().toString(36).slice(2, 9), name: `${M.name}, ${new Date(v.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`.slice(0, 60), a: v.a, b: v.b, names: v.names ?? {}, created: Date.now(), updated: Date.now() } }); say('Opened as a new map') } })
}

