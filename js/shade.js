// Every way to color a place by a number. Districts, precincts, counties and cities all use the same ones, so a color always means the same thing.
import { S, load, lead } from './model.js'
import { num, pct } from './ui.js'
import { votesOf, voteName, gap } from './plan.js'
import { leanTone } from './looks.js'
import { scale, leanKey, NOBODY } from './lean.js'
export const WAYS = [['lean', 'Partisan Lean'], ['group', 'Group Share'], ['all', 'Every Group'], ['swing', 'Swing'], ['turnout', 'Turnout'], ['edu', 'Education'], ['inc', 'Income'], ['dense', 'Density'], ['height', 'Height'], ['steep', 'Steepness']]
export const GROUPS = [['minority', 'All minority'], ['black', 'Black'], ['hispanic', 'Hispanic'], ['asian', 'Asian'], ['native', 'Native'], ['pacific', 'Pacific']], BASES = [['vap', 'Voting age'], ['cvap', 'Citizens of voting age'], ['pop', 'Everyone']]
const AT = { hispanic: 2, black: 3, asian: 4, native: 5, pacific: 6 }, WHO = { vap: 'voting-age people', cvap: 'voting-age citizens', pop: 'people' }
export const groupName = g => GROUPS.find(x => x[0] === g)[1]
export const share = (v, g) => !v[0] ? 0 : g === 'minority' ? 1 - v[1] / v[0] : v[AT[g]] / v[0]

// ---- schooling and household income come in a file of their own, the first time he asks for them ----
export const NEEDS = ['edu', 'inc'], fetchMore = async L => L.more ??= await load(`data/more/${L.st}.json`)
// Households in each of the Census Bureau's 16 income bands. The middle household's income is worked out inside its band, the way the Bureau does it.
const BANDS = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 100, 125, 150, 200, 250]
export function median(h) { const all = h.reduce((a, b) => a + b, 0); if (!all) return null; let n = 0; for (let i = 0; i < 16; i++) { if (n + h[i] >= all / 2) return i === 15 ? 200 : BANDS[i] + (all / 2 - n) / h[i] * (BANDS[i + 1] - BANDS[i]); n += h[i] } return 200 }   // in thousands of dollars. The top band has no end, so it stays at $200,000 or more
export const money = v => v >= 200 ? '$200,000 or more' : `$${num(Math.round(v * 10) * 100)}`
export const milesOf = L => L.miles ??= Float64Array.from(L.u.area, (a, i) => a / 1e8 * 69.05 * 69.17 * Math.cos(L.at(i)[1] * Math.PI / 180))   // square miles

// ---- colors ----
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), rgb = c => `rgb(${c.join()})`, steps = l => v => { const x = Math.max(0, Math.min(1, v)) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)); return rgb(mix(l[i], l[i + 1], x - i)) }
export const warm = steps([[236, 232, 222], [196, 140, 84], [84, 36, 60]]), cool = steps([[238, 235, 216], [104, 171, 158], [24, 62, 104]]), earth = v => { const x = Math.max(0, Math.min(1, v)), i = Math.max(1, EARTH.findIndex(e => x <= e[0])), [a, p] = EARTH[i - 1], [b, q] = EARTH[i]; return rgb(mix(p, q, (x - a) / (b - a))) }
const EARTH = [[0, [47, 98, 74]], [.2, [127, 154, 92]], [.45, [189, 154, 94]], [.7, [150, 105, 75]], [1, [236, 231, 223]]]
// Every group at once: the largest group's color, lighter when it's a smaller majority, and a blend of two when neither has one
const HUES = [null, ['White', [222, 214, 196]], ['Hispanic', [232, 158, 52]], ['Black', [46, 172, 153]], ['Asian', [176, 112, 214]], ['Native', [222, 208, 58]], ['Pacific', [112, 160, 240]]], PAPER = [247, 244, 236], MIXED = [140, 141, 150]
export function mostly(v) { const l = [1, 2, 3, 4, 5, 6].map(i => [i, v[i]]).sort((a, b) => b[1] - a[1]), all = l.reduce((s, x) => s + x[1], 0); return all ? { a: l[0][0], b: l[1][0], p: l[0][1] / all, q: l[1][1] / all } : null }
const blend = v => { const m = mostly(v); if (!m) return null; const c = HUES[m.a][1]; return rgb(m.p >= .5 ? mix(c, PAPER, m.p >= .8 ? 0 : (.8 - m.p) / .3 * .55) : m.p + m.q >= .66 ? mix(c, HUES[m.b][1], .5) : MIXED) }
export const says = v => { const m = mostly(v); return !m ? 'Nobody lives here' : m.p >= .5 ? `Mostly ${HUES[m.a][0]}` : m.p + m.q >= .66 ? `${HUES[m.a][0]} and ${HUES[m.b][0]}` : 'No group near half' }
const swatches = () => `<b>Every group</b><small>the largest, lighter when it\u2019s close to half</small><span class="hues">${HUES.slice(1).map(([n, c]) => `<u><i style="background:${rgb(c)}"></i>${n}</u>`).join('')}<u><i style="background:${rgb(mix(HUES[1][1], HUES[3][1], .5))}"></i>Blend: two groups</u><u><i style="background:${rgb(MIXED)}"></i>Three or more</u></span>`

// ---- the numbers behind each way ----
const swung = ([a, b, c, d]) => a + b > 0 && c + d > 0 ? ((c - d) / (c + d) - (a - b) / (a + b)) * 100 : null, most = new Map(), ends = (L, j) => { const k = L.st + j; if (!most.has(k)) { const l = [...L.u.land[j]].sort((a, b) => a - b); most.set(k, [l[Math.floor(l.length * .01)], l[Math.floor(l.length * .99)] || 1]) } return most.get(k) }
const weigh = (L, j) => (L.heavy ??= {})[j] ??= Float64Array.from(L.u.land[j], (v, i) => v * (L.u.area[i] || 1)), wide = L => L.wide ??= Float64Array.from(L.u.area, a => a || 1)
// need: lists with one number for each precinct, which add up to any larger place. value: what the sums say, or null. tone: its color. text: in words
export function way(L, how, o) {
  const people = L.u[o.base ?? 'vap'] ?? L.u.vap
  if (how === 'lean') return { need: votesOf(L, o.vote, o.shift), value: s => s[0] + s[1] > 0 ? gap(s[0], s[1], s[2]) : null, tone: leanTone, none: NOBODY, text: v => lead(v), key: () => leanKey(o.vote, L) }
  if (how === 'group') return { need: people, value: v => share(v, o.group), tone: v => warm(v / .8), text: v => `${pct(v * 100)} ${o.group === 'minority' ? 'minority' : groupName(o.group)}`, key: () => scale(groupName(o.group), `share of ${WHO[o.base ?? 'vap']}`, x => warm(x), ['0%', '20%', '40%', '60%', '80%']) }
  if (how === 'all') return { need: people, value: v => v[0] ? v : null, tone: blend, none: NOBODY, text: says, key: swatches }
  if (how === 'swing') { const a = votesOf(L, o.from, 0), b = votesOf(L, o.vote, 0); return { need: [a[0], a[1], b[0], b[1]], value: swung, tone: v => leanTone(v * 2), none: NOBODY, text: v => `Swung ${lead(v)}`, key: () => scale('Swing', `${voteName(o.from)} to ${voteName(o.vote)}`, x => leanTone(x * 160 - 80), ['R +40', 'R +20', 'None', 'D +20', 'D +40']) } }
  if (how === 'turnout') return { need: [votesOf(L, o.vote, 0)[2], L.u.vap[0]], value: s => s[1] > 0 ? Math.min(1.2, s[0] / s[1]) : null, tone: v => cool((v - .2) / .7), none: NOBODY, text: v => `${v >= 1 ? 'All' : pct(v * 100) + ' of adults'} voted`, key: () => scale('Turnout', `${voteName(o.vote)}, share of adults in 2020`, x => cool(x), ['20%', '38%', '55%', '73%', '90%']) }
  if (how === 'edu') return { need: [L.more?.a ?? [], L.more?.b ?? []], value: s => s[0] > 0 ? s[1] / s[0] : null, tone: v => cool(v / .8), none: NOBODY, text: v => `${pct(v * 100)} with a bachelor\u2019s degree`, key: () => scale('Bachelor\u2019s degree or more', 'share of people 25 and over', x => cool(x), ['0%', '20%', '40%', '60%', '80%']) }
  if (how === 'inc') return { need: L.more?.h ?? [], value: median, tone: v => cool((v - 25) / 150), none: NOBODY, text: v => `${money(v)} for the middle household`, key: () => scale('Household income', 'the middle household', x => cool(x), ['$25K', '$63K', '$100K', '$138K', '$175K']) }
  if (how === 'dense') return { need: [L.u.pop[0], milesOf(L)], value: s => s[1] > 0 ? s[0] / s[1] : null, tone: v => cool(Math.log10(Math.max(1, v)) / 4.3), none: NOBODY, text: v => `${v < 10 ? v.toFixed(1) : num(v)} people per square mile`, key: () => scale('Density', 'people per square mile', x => cool(x), ['1', '10', '140', '1,700', '20,000']) }
  const j = how === 'height' ? 2 : 3, [lo, hi] = ends(L, j); return { need: [weigh(L, j), wide(L)], value: s => s[0] / s[1], tone: how === 'height' ? v => earth((v - lo) / (hi - lo || 1)) : v => warm(v / hi), text: v => how === 'height' ? `${num(v)} ft high on average` : `${(v / 10).toFixed(1)}\u00B0 average slope`, key: how === 'height' ? () => scale('Average height', 'above sea level', x => earth(x), [0, .25, .5, .75, 1].map(x => `${num(lo + (hi - lo) * x)} ft`)) : () => scale('Steepness', 'average slope', x => warm(x), [0, .25, .5, .75, 1].map(x => `${(hi * x / 10).toFixed(0)}\u00B0`)) }
}
export const sums = (w, l) => w.need.map(a => { let s = 0; for (const i of l) s += a[i] ?? 0; return s })
export const colorOf = (w, s) => { const v = w.value(s); return v === null || v !== v ? w.none ?? null : w.tone(v) }
