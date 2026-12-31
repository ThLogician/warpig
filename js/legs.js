// The two chambers of every state's legislature: which lines each election was held on, and what each district is called.
import { STATES, load } from './model.js'
export const LEG = k => k === 'U' || k === 'L'   // State Senate, State House
export const FROM = 2000                          // the first year on record here
// data/leg/i.json, written by build.py. v: the first election on each map (below zero: no file of those lines exists). e: the years each chamber was elected. n: districts that go by a name. o: today's districts in the order the Census Bureau lists them, where that isn't by number. t: notes
let I = null; export const legs = () => load('data/leg/i.json').then(j => { I = j }), known = () => !!I
export const names = (st, k) => I?.n[st]?.[k]
// Every race has a number of its own. The last four digits are the district on the map, and what's before them is the seat, where a district fills its seats one by one
export const shape = d => d % 1e4, seat = d => Math.floor(d / 1e4)
export const from = (st, k, y) => I?.v[st]?.[k]?.findLast(a => Math.abs(a) <= y) ?? 0   // the first election on the lines in use that year
export const newest = (st, k, y) => from(st, k, y) === I?.v[st]?.[k]?.at(-1)
export const elections = (st, k) => I?.e[st]?.[k] ?? []
export const note = (st, k, y) => I?.t[`${st}-${k}-${y}`] ?? ''
export const order = (st, k) => I?.o[st]?.[k]
export const chamber = (st, k) => k === 'U' ? st === 'NE' ? 'Legislature' : 'Senate' : { CA: 'Assembly', NV: 'Assembly', NY: 'Assembly', WI: 'Assembly', NJ: 'General Assembly', MD: 'House of Delegates', VA: 'House of Delegates', WV: 'House of Delegates' }[st] ?? 'House of Representatives'
// 1281 is 28A. Massachusetts, Vermont, New Hampshire's House, Alaska's Senate and Nevada's Senate before 2012 use names or letters
const plain = g => g > 1000 ? `${Math.floor((g - 1000) / 10)}${'ABC'[(g - 1000) % 10 - 1]}` : String(g), nth = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
const both = t => { const l = t.split('-'); return l.length > 2 ? `${l.slice(0, -1).join(', ')} & ${l.at(-1)}` : l.join(' & ') }
export function tag(st, k, d) {   // as short as it can be, for the map itself
  const g = shape(d), n = names(st, k)?.[g - 1]; if (!n) return st === 'WV' && k === 'U' && g === 8 && seat(d) % 2 === 0 && seat(d) ? '17' : plain(g); if (/^(\d+|[A-T])$/.test(n)) return n
  const m = /^(.*?)(?: (\d+)(?:-(\d+))?)?$/.exec(n); return st === 'MA' ? `${m[2] ? nth(+m[2]) + ' ' : ''}${both(m[1])}` : st === 'VT' ? `${m[1]}${m[2] ? `-${m[2]}${m[3] ? `-${m[3]}` : ''}` : ''}` : n
}
const byName = (st, k, d) => { const n = names(st, k)?.[shape(d) - 1]; return !!n && !/^(\d+|[A-T])$/.test(n) }
const code = (st, k) => ['AZ', 'ID', 'NJ', 'WA', 'NE'].includes(st) ? 'LD' : k === 'U' ? 'SD' : ['CA', 'NV', 'NY', 'WI'].includes(st) ? 'AD' : 'HD'
export const district = (st, k, d) => byName(st, k, d) ? `${st} ${k === 'U' ? 'Senate' : 'House'}, ${tag(st, k, d)}` : `${st} ${code(st, k)}-${tag(st, k, d)}`   // VA HD-21, MA House, 3rd Essex
// Which of a district's seats, where each is a race of its own
export function part(st, k, d) { const p = seat(d); return !p || st === 'WV' ? '' : st === 'ID' ? `Seat ${'AB'[p - 1]}` : st === 'SD' ? `District ${shape(d)}${'AB'[p - 1]}` : st === 'WA' || st === 'AR' ? `Position ${p}` : st === 'GA' ? `Post ${p}` : `Seat ${p}` }
export const place = (st, k, d) => `${district(st, k, d)}${part(st, k, d) ? `, ${part(st, k, d)}` : ''}`
export const loadLines = async (st, k, y) => { if (!I) await legs(); const a = from(st, k, y); return a > 0 ? load(`data/leg/${st}-${k}-${a}.json`) : null }
// The whole country's districts, ready made for the flat map: each decade's first lines in one file, and whatever a state changed later in it in another
const DECADES = [2000, 2002, 2012, 2022], decade = a => DECADES.findLast(x => x <= a + 1)
export async function flatLines(k, y) {
  if (!I) await legs(); const want = Object.keys(STATES).map(st => [st, from(st, k, y)]).filter(([, a]) => a > 0), first = (st, a) => I.v[st][k].find(x => x > 0 && decade(x) === decade(a)) === a, file = (st, a) => `data/leg/flat/${k}-${decade(a)}${first(st, a) ? '' : 'x'}.json`
  let lost = 0; const got = Object.fromEntries(await Promise.all([...new Set(want.map(([st, a]) => file(st, a)))].map(async f => [f, await load(f).catch(() => { lost++; return {} })]))); return [Object.fromEntries(want.map(([st, a]) => { const o = got[file(st, a)][st]; return [st, first(st, a) ? o : o?.[a]] })), lost]
}
export const always = st => ['U', 'L'].flatMap(k => (I?.v[st]?.[k] ?? []).filter(a => a > 0).map(a => `data/leg/${st}-${k}-${a}.json`))   // every line file a state has, for keeping it offline
