// How a state or the whole country voted over the years: the small chart in the right column, the large one, and the House seats filled between elections.
import { S, SHADE, load, congress } from './model.js'
import { now, tones, party, rank, OFFICE, ORDER, PLACES, leadOf, longDay, id, within } from './results.js'
import { LEG } from './legs.js'
import { $, esc, dialog, open } from './ui.js'
import { jump, lookAt } from './app.js'
let T, X, asked
export const ensure = () => asked ??= Promise.all([load('data/votes/story.json').then(j => { T = j }), load('data/votes/specials.json').then(j => { X = j })]).catch(() => { asked = null })
export const told = () => !!T
const split = t => [...t.matchAll(/([A-Z]+)(\d+)/g)].map(m => [m[1], +m[2]]).sort((a, b) => rank(a[0]) - rank(b[0]))
// One bar for every election. Seats fill it from the bottom for Democrats and from the top for Republicans. A single race rises for one party and falls for the other
const past = (k, st) => { const l = T?.[k]?.[st]; if (!l) return []; return l.map(q => typeof q[1] === 'string' && q.length === 2 ? { y: q[0], parts: split(q[1]) } : { y: q[0], w: q[1], m: q[2], who: q[3], sp: q[4] }) }
const words = q => q.parts ? q.parts.slice().sort((a, b) => b[1] - a[1]).map(([p, n]) => `${n} ${party(p, n === 1 ? 0 : 1)}`).join(', ') : `${q.who}, ${q.m === null ? party(q.w) : leadOf(q.w, q.m)}${q.sp ? ', special election' : ''}`
const under = p => rank(p) <= rank('G')
function svg(l, w, h, at) {
  const step = w / l.length, mid = h / 2, o = l.map((q, i) => {
    const x = i * step + step * .12, b = step * .76, here = q.y === at; let s = ''
    if (q.parts) { const all = q.parts.reduce((a, p) => a + p[1], 0); let y = h; for (const [p, n] of q.parts) { const t = n / all * h; y -= t; s += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${b.toFixed(2)}" height="${t.toFixed(2)}" fill="${tones(p)[1]}"/>` } }
    else { const t = Math.max(3, Math.min(40, q.m ?? 40) / 40 * mid), up = under(q.w); s = `<rect x="${x.toFixed(2)}" y="${(up ? mid - t : mid).toFixed(2)}" width="${b.toFixed(2)}" height="${t.toFixed(2)}" fill="${tones(q.w)[q.m === null ? 0 : 1]}"/>` }
    return `<g data-i="${i}" ${here ? 'class="here"' : ''}><rect x="${(i * step).toFixed(2)}" y="0" width="${step.toFixed(2)}" height="${h}" fill="transparent"/>${s}${here ? `<rect x="${(x - 1).toFixed(2)}" y="-1" width="${(b + 2).toFixed(2)}" height="${h + 2}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>` : ''}</g>`
  }).join('')
  return `<svg viewBox="-1 -2 ${w + 2} ${h + 4}" preserveAspectRatio="none" role="img" aria-label="${esc(l.length ? `${l[0].y} to ${l.at(-1).y}. ${words(l.find(q => q.y === at) ?? l.at(-1))}` : '')}">${o}<path d="M0 ${mid}H${w}" stroke="var(--ink)" stroke-width=".8" stroke-dasharray="3 3" opacity=".55" pointer-events="none"/></svg>`
}
const NAME = { H: 'Seats', P: 'Margins', S: 'Senate races', G: 'Governor\u2019s races', U: 'Senate seats', L: 'House seats' }, US = { H: 'House seats', P: 'Electoral votes', S: 'Senate seats', G: 'Governors', U: 'State senate seats', L: 'State house seats' }
export function chart(st) {   // the small one, around the year on screen
  const { k, y } = now(), l = past(k, st ? within(st, y) : 'US'); if (l.length < 3) return ''; const n = k === 'H' || LEG(k) || !st ? 26 : 30; let i = LEG(k) ? Math.max(0, l.findLastIndex(q => q.y <= y)) : l.findIndex(q => q.y >= y); if (i < 0) i = l.length - 1; const from = Math.max(0, Math.min(l.length - n, i > l.length - n ? l.length - n : i - (n >> 1))), part = l.slice(from, from + n)
  return `<div class="tale"><div class="th"><b>${st ? NAME[k] : US[k]}</b><button data-tale>Every Year</button></div><div class="tb" data-from="${from}">${svg(part, 260, 74, y)}</div><div class="ty"><span>${part[0].y}</span><span id="tw">${esc(words(l.find(q => q.y === y) ?? l[i]))}</span><span>${part.at(-1).y}</span></div></div>`
}
export function wire(box, st) {
  const b = box.querySelector('.tb'); if (!b) return; const { k, y } = now(), l = past(k, st ? within(st, y) : 'US'), from = +b.dataset.from, at = e => l[from + +(e.target.closest('[data-i]')?.dataset.i ?? NaN)], tw = box.querySelector('#tw'), was = tw.textContent
  b.onpointermove = e => { const q = at(e); if (q) tw.textContent = `${q.y}: ${words(q)}` }; b.onpointerleave = () => { tw.textContent = was }; b.onclick = e => { const q = at(e); if (q) jump(k, q.y) }; box.querySelector('[data-tale]').onclick = () => large(k, st ? within(st, y) : 'US')
}
export function large(k = now().k, st = S.st ?? 'US') {
  const d = dialog(`<div class="big"><div class="top"><select id="ts" aria-label="Place"><option value="US">United States</option>${Object.entries(PLACES).map(([s, n]) => `<option value="${s}" ${s === st ? 'selected' : ''}>${n}</option>`).join('')}</select><div class="seg" role="radiogroup" aria-label="Office">${ORDER.map(x => `<button role="radio" data-k="${x}" aria-checked="${x === k}">${OFFICE[x]}</button>`).join('')}</div><button data-x aria-label="Close">\u2715</button></div><p id="tq" aria-live="polite"></p><div class="tl" tabindex="0"></div><p class="dim" id="tn"></p></div>`); d.classList.add('wide'); d.addEventListener('close', () => d.classList.remove('wide'), { once: true })
  const show = () => {
    const l = past(k, st), box = d.querySelector('.tl'), q = d.querySelector('#tq'), y = now().k === k ? now().y : 0, w = Math.max(box.clientWidth || 640, l.length * 13), i0 = l.findIndex(x => x.y === y); d.querySelector('#tn').textContent = !l.length ? '' : l[0].parts ? `Each bar is one election, ${l[0].y} to ${l.at(-1).y}. Tap one to see its map.${k === 'S' || k === 'G' || LEG(k) ? ' Everyone in office once that year\u2019s winners were in.' : ''}` : 'Democrats rise above the line and Republicans fall below it. The taller the bar, the bigger the win. Tap one to see its map.'
    if (!l.length) { box.innerHTML = '<p>Nothing on record.</p>'; q.textContent = ''; return } box.innerHTML = `<div style="width:${w}px">${svg(l, w, 230, y)}<div class="yr">${l.map((x, i) => x.y % (l.length > 70 ? 20 : 10) === 0 && l.findIndex(z => z.y === x.y) === i ? `<span style="left:${(i + .5) / l.length * 100}%">${x.y}</span>` : '').join('')}</div></div>`; box.querySelector('svg').style.height = '230px'
    const say = x => { q.innerHTML = x ? `<b>${x.y}</b> ${esc(words(x))}` : '' }; say(l[i0] ?? l.at(-1)); box.scrollLeft = (i0 < 0 ? l.length : i0) / l.length * w - box.clientWidth / 2; const at = e => l[+(e.target.closest('[data-i]')?.dataset.i ?? NaN)]
    box.onpointermove = e => { const x = at(e); if (x) say(x) }; box.onclick = e => { const x = at(e); if (x) { d.close(); jump(k, x.y, st === 'US' ? undefined : st) } }
  }
  d.querySelector('#ts').onchange = e => { st = e.target.value; show() }; d.querySelector('.seg').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; k = b.dataset.k; for (const x of d.querySelectorAll('.seg [data-k]')) x.setAttribute('aria-checked', x === b); show() }; show()
}
// ---- House seats filled between regular elections ----
export function termSpecials(st) {   // the ones during the Congress this election chose
  const { k, y, chart } = now(); if (k !== 'H' || chart || !S.set.specials || !X) return []; const n = congress(y)
  return (X[st] ?? []).filter(q => q[0] === n).map(([, d, day, total, c, how]) => { const w = c[0][2], r = c[1], m = total && r?.[3] ? Math.max(.001, (c[0][3] - r[3]) / total * 100) : null; return { st, d, k, y, n: 1, total, c, t: { ...(how === 'q' ? { q: true } : {}), ...(how === 't' ? { t: true, n: true } : {}) }, w, m, only: m === null ? w : null, who: c[0][1], full: c[0][0], day, sp: true } })
}
export function specialsRow(st) { const l = st ? termSpecials(st) : Object.keys(PLACES).flatMap(termSpecials); const { y } = now(); return l.length ? `<button id="spec">Filled between elections<small>${l.length} ${l.length === 1 ? 'seat' : 'seats'}, ${y + 1} to ${y + 2}</small></button>` : '' }
export function wireSpecials(st) { const b = $('spec'); if (b) b.onclick = () => { const l = (st ? termSpecials(st) : Object.keys(PLACES).flatMap(termSpecials)).sort((a, b) => (a.day || '9') < (b.day || '9') ? -1 : 1); open(b, l.map(r => ({ t: `${id(r.st, r.d)}  ${r.who}`, s: [r.day ? new Date(r.day + 'T12:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '', r.only ? r.w : leadOf(r.w, r.m)].filter(Boolean).join(', '), go: () => lookAt(r) }))) } }
