// Census blocks, fetched a neighborhood at a time. They're numbered across the whole state, precinct by precinct.
import { locator, boxOf, GRID } from './shape.js'
import { load } from './model.js'
export function index(L, j, get, some) {
  const n = j.per.length, first = new Int32Array(n), file = new Int32Array(n), order = [], starts = []; let at = 0
  j.chunks.forEach((l, c) => { starts.push(at); for (const u of l) { file[u] = c; first[u] = at; at += j.per[u]; order.push(u) } }); starts.push(at)
  const firsts = Int32Array.from(order, u => first[u]), of = g => { let a = 0, b = order.length - 1; while (a < b) { const m = a + b + 1 >> 1; firsts[m] <= g ? a = m : b = m - 1 } return order[a] }
  const got = new Map(), busy = new Map(), box = j.box.map(b => b.map(v => v * GRID))
  const bk = {
    n: j.n, per: j.per, first, file, starts, of, box, places: j.places, chunks: j.chunks, got,
    // one file, opened. soon: it's on screen, so the map will want it too
    want(c, soon) { if (got.has(c)) { const t = got.get(c); got.delete(c); got.set(c, t); return Promise.resolve(t) } if (!busy.has(c)) busy.set(c, get(c, soon).then(t => { t.find = locator(t); got.set(c, t); for (const k of got.keys()) { if (got.size <= 40) break; got.delete(k) } return t }).finally(() => busy.delete(c))); return busy.get(c) },
    near: (x0, y0, x1, y1) => { const l = []; box.forEach((b, c) => { if (b[0] <= x1 && b[2] >= x0 && b[1] <= y1 && b[3] >= y0) l.push(c) }); return l },
    // the block under a point: its number, or -1 (not here, or not fetched yet)
    at(x, y) { for (const c of bk.near(x, y, x, y)) { const t = got.get(c); if (!t) continue; const f = t.find(x, y); if (f >= 0) return t.first + f } return -1 },
    mids(t) { if (!t.mid) { t.mid = new Float64Array(t.n * 2); for (let f = 0; f < t.n; f++) { const b = boxOf(t, f); t.mid[f * 2] = (b[0] + b[2]) / 2; t.mid[f * 2 + 1] = (b[1] + b[3]) / 2 } } return t.mid },
    chunkOf: g => file[of(g)],
    // A real map's split precincts also come together in one small file. If that's less to read than the whole files they sit in, here it is
    async few(us) {
      if (!some || !us.length) return null; const real = await load(`data/official/${L.st}.json`).catch(() => ({})), size = l => { let s = 0; for (const c of new Set(l.map(u => file[u]))) s += starts[c + 1] - starts[c]; return s }, all = size(us); let best = 0, key
      for (const k in real) { const b = real[k].b; if (!b) continue; let own = 0; for (const u in b) own += j.per[u]; const gain = all - own - size(us.filter(u => !(u in b))); if (gain > best) { best = gain; key = k } }
      return key ? some(key, Object.keys(real[key].b).map(Number)).then(t => { t.at = new Map(); let k = 0; for (const u of t.units) { t.at.set(u, k); k += j.per[u] } return t }, () => null) : null
    },
    id(g) { const u = of(g), t = got.get(file[u]), f = g - t.first; return L.u.ids[u].slice(0, 5) + String(t.tract[f]).padStart(6, '0') + String(t.block[f]).padStart(4, '0') },
  }
  return bk
}
export async function blocks(L) { return L.bk ??= await import('./ask.js').then(async ({ ask }) => index(L, await ask({ do: 'index', st: L.st }), (c, soon) => ask({ do: 'chunk', st: L.st, c, soon }), (key, units) => ask({ do: 'few', st: L.st, key, units }))) }
// Every block number in the state, so a file of blocks can be read without fetching any shapes. fips: the state's two digits
export async function numbers(L) { const bk = await blocks(L); return bk.ids ??= await import('./ask.js').then(({ ask }) => ask({ do: 'ids', st: L.st })) }
export function whole(L, ids) {   // full 15-digit block number to its place in line
  const m = new Map(), bk = L.bk; for (let c = 0; c < bk.chunks.length; c++) for (const u of bk.chunks[c]) { const co = L.u.ids[u].slice(0, 5); for (let g = bk.first[u], e = g + bk.per[u]; g < e; g++) m.set(+(co + String(ids.tract[g]).padStart(6, '0') + String(ids.block[g]).padStart(4, '0')), g) } return m
}
