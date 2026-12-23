// The right-hand column: ring chart and party buttons.
import { S, STATES, SHADE, TOSS, races, group, GROUPS } from './model.js'
import { $ } from './ui.js'
const arc = (r0, r1, a, b) => { const p = (r, t) => `${(100 + r * Math.sin(t)).toFixed(2)} ${(100 - r * Math.cos(t)).toFixed(2)}`, big = Math.abs(b - a) > Math.PI ? 1 : 0, s = b > a ? 1 : 0; return `M${p(r1, a)}A${r1} ${r1} 0 ${big} ${s} ${p(r1, b)}L${p(r0, b)}A${r0} ${r0} 0 ${big} ${1 - s} ${p(r0, a)}Z` }
// counts: { D:[current,safe,likely,lean,tilt], R:[...], T }. Democrats run clockwise from the bottom, Republicans the other way.
export function ring(counts, center) {
  const sum = a => a.reduce((x, y) => x + y, 0), D = sum(counts.D), R = sum(counts.R), all = D + R + counts.T, out = [], TAU = Math.PI * 2 * .99999
  if (!all) { $('ring').innerHTML = ''; return }
  const put = (r0, r1, a, n, dir, color, name) => { if (!n) return a; const b = a + dir * n / all * TAU, mid = (a + b) / 2, r = (r0 + r1) / 2, full = n === all; out.push(`<path d="${full ? `M100 ${100 - r1}A${r1} ${r1} 0 1 1 99.99 ${100 - r1}ZM100 ${100 - r0}A${r0} ${r0} 0 1 0 100.01 ${100 - r0}Z` : arc(r0, r1, a, b)}" fill="${color}" fill-rule="evenodd" stroke="#ddd" stroke-width=".8"><title>${name}: ${n}</title></path>`); if (n / all >= .04) out.push(`<text x="${100 + r * Math.sin(mid)}" y="${100 - r * Math.cos(mid)}">${n}</text>`); return b }
  for (const [p, dir] of [['D', 1], ['R', -1]]) { let a = Math.PI; counts[p].forEach((n, i) => { a = put(74, 98, a, n, dir, SHADE[p][i], `${GROUPS[i]} ${p === 'D' ? 'Democratic' : 'Republican'}`) }) }
  put(74, 98, Math.PI + D / all * TAU, counts.T, 1, TOSS, 'No leader')
  put(54, 73, Math.PI, D, 1, SHADE.D[1], 'Democratic'); put(54, 73, Math.PI, R, -1, SHADE.R[1], 'Republican'); put(54, 73, Math.PI + D / all * TAU, counts.T, 1, TOSS, 'No leader')
  $('ring').innerHTML = `<svg viewBox="0 0 200 200" role="img" aria-label="Democratic ${D}, Republican ${R}${counts.T ? `, no leader ${counts.T}` : ''}">${out.join('')}<text x="100" y="100" style="font:22px Head,serif">${center}</text></svg>`
}
export function tally(list) { const c = { D: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0], T: 0 }; for (const r of list) { if (r.off) continue; if (r.only) c[r.only][0]++; else if (!r.m || r.diff && Math.abs(r.m) < .01) c.T++; else c[r.m > 0 ? 'D' : 'R'][group(r.m)]++ } return c }
export function party(counts, pick) {
  const n = { D: counts.D.reduce((a, b) => a + b, 0), R: counts.R.reduce((a, b) => a + b, 0) }, order = n.R > n.D ? ['R', 'D'] : ['D', 'R']
  $('party').classList.toggle('big', Math.max(n.D, n.R) > 9); $('party').innerHTML = order.map(p => `<button data-p="${p}" style="background:${SHADE[p][1]}" class="${pick && S.pick !== p ? 'off' : ''}" ${pick ? `aria-pressed="${S.pick === p}"` : ''}>${p === 'D' ? 'Democrats' : 'Republicans'} ${S.cmp ? '\u2191' : ''}${n[p]}</button>`).join('')
}
export function results() {
  const list = S.st && S.set.seats === 'state' ? races(S.st) : Object.keys(STATES).flatMap(races), c = tally(list)
  ring(c, S.cmp ? `<tspan font-size="13">${S.cmp} to ${S.year}</tspan>` : S.src === 'mine' ? '<tspan font-size="15">My map</tspan>' : S.year); party(c, !!S.edit)
}
