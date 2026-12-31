// Which states work without internet. Virginia comes with the app, and any state he opens is kept. This list adds whole states, census blocks included, or lets them go.
import { S, STATES, EVERY, MORE, load } from './model.js'
import { legs, always } from './legs.js'
import { num, say } from './ui.js'
import { FRESH } from './plan.js'
export const DATA = 'data-2'
export const light = s => [`data/lines/${s}.json`, `data/units/${s}.json`, `data/water/${s}.json`, `data/shapes/${s}.bin`, `data/official/${s}.json`, `data/blocks/${s}/i.json`, `data/people/${s}.json`, `data/more/${s}.json`, `data/roads/${s}.bin`, ...(FRESH.includes(s) ? [`data/new/${s}.json`] : []), ...(S.set.hub && !MORE[s] ? [`data/recent/${s}.json`] : [])]
const mb = b => b < 1e6 ? '<1 MB' : `${num(b / 1e6)} MB`
async function files(c, s, get) {   // everything one state is made of, once its two lists are here
  const read = async u => (await (await c.match(u) ?? (get ? (await grab(c, u), await c.match(u)) : null))?.json()) ?? null, l = light(s), [o, b, p, q] = [await read(`data/official/${s}.json`), await read(`data/blocks/${s}/i.json`), await read('data/past/i.json'), await read('data/cty/i.json')]
  await legs().catch(() => 0); return { list: [...l, ...always(s), ...Object.keys(o ?? {}).filter(k => o[k].b).map(k => `data/cuts/${s}-${k}.bin`), ...(b ? [`data/blocks/${s}/ids.bin`, ...b.chunks.map((_, i) => `data/blocks/${s}/${i}.bin`)] : []), ...(p?.[s] ?? []).map(v => `data/past/${s}-${v[1]}.json`), ...(q?.[s] ?? []).map(y => `data/cty/${s}-${y}.json`)], known: !!(o && b && p && q) }
}
const have = async (keys, c, s) => { if (!keys.has(`data/units/${s}.json`)) return 0; const { list, known } = await files(c, s); return known && list.every(u => keys.has(u)) ? 2 : 1 }
const busy = new Map()
// One file out of thousands failing on shaky wifi shouldn't cost the state: three more tries, each a little later. "no-store" keeps each file once: neither the browser nor sw.js makes a copy of its own
const grab = async (c, u, left = 3) => { try { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw Error(r.status); await c.put(u, r) } catch (e) { if (e.name === 'QuotaExceededError') throw e; if (!left || !navigator.onLine) throw e; await new Promise(r => setTimeout(r, 500 * (4 - left))); return grab(c, u, left - 1) } }
async function add(s, tell) {
  const c = await caches.open(DATA), { list } = await files(c, s, true); let n = 0, at = 0, stop = false; busy.set(s, () => { stop = true })
  const some = async () => { while (at < list.length && !stop) { const u = list[at++]; if (!await c.match(u)) await grab(c, u); tell(++n / list.length) } }; try { await Promise.all([some(), some(), some(), some(), some()]); if (stop) throw Error('stopped') } finally { busy.delete(s) }
}
async function drop(s) { const c = await caches.open(DATA); for (const r of await c.keys()) { const u = new URL(r.url).pathname; if (new RegExp(`/data/(?:(?:lines|units|water|shapes|official|people|more|new|roads|recent)/${s}\\.\\w+|(?:cuts|past|cty|leg)/${s}-.*|blocks/${s}/.*)$`).test(u)) await c.delete(r) } }
// Keep Every State goes on after the window is closed, and shows how far it is when it's opened again
let got = {}, tell = () => {}, all = false
const why = e => e.message === 'stopped' ? 'stopped' : e.name === 'QuotaExceededError' ? 'no room' : 'didn\u2019t finish'
async function one(s) { try { await add(s, f => tell(s, `${Math.floor(f * 100)}%`)); got[s] = 2; tell(s, 'saved', 1) } catch (e) { got[s] = 1; tell(s, why(e), .5); throw e } }
async function every(l) {
  if (all) return; all = true; let miss = 0, full = false; try { for (const s of l) if (got[s] !== 2 && !busy.has(s)) { await one(s).catch(e => { miss++; full = e.name === 'QuotaExceededError' }); if (full || !all) break } } finally { const whole = all; all = false; tell(); if (whole) say(full ? 'This browser has no room for more. The states already saved still work' : miss ? `${miss} ${miss === 1 ? 'state' : 'states'} didn\u2019t finish. Try again when the connection is better` : 'Every state now works without internet') }
}
// After an update, states he keeps in full get the few small files that came with it, so they stay complete
export async function mend() {
  const c = await caches.open(DATA), root = new URL('./', document.baseURI).pathname, keys = new Set((await c.keys()).map(r => new URL(r.url).pathname.replace(root, '')))
  for (const [s] of EVERY) if (s !== 'VA' && keys.has(`data/blocks/${s}/ids.bin`)) { const { list, known } = await files(c, s), miss = known ? list.filter(u => !keys.has(u)) : []; if (miss.length < 20) for (const u of miss) await grab(c, u) }
}
export async function page(p) {
  const was = { ...got }; let c, keys, sizes; try { c = await caches.open(DATA); const root = new URL('./', document.baseURI).pathname; keys = new Set((await c.keys()).map(r => new URL(r.url).pathname.replace(root, ''))); sizes = await load('data/sizes.json') } catch { p.innerHTML = '<h2>Offline</h2><p>This browser isn\u2019t letting WarPig keep files. Install it as an app, or use a normal window.</p>'; return }
  const l = EVERY.map(x => x[0]); const now = await Promise.all(l.map(s => have(keys, c, s))); l.forEach((s, i) => { if (got[s] === was[s]) got[s] = now[i] }); if (p.dataset.at !== 'offline') return   // looking takes a moment, and a state that finished saving in it is saved
  const word = s => busy.has(s) ? 'saving\u2026' : got[s] === 2 ? 'saved' : got[s] ? `partly, ${mb(sizes[s])}` : mb(sizes[s]), used = async () => { const q = await navigator.storage?.estimate?.().catch(() => null); const e = p.querySelector('#used'); if (e && q) e.textContent = `WarPig is using ${mb(q.usage)}. This browser allows up to ${num(q.quota / 1e9)} GB.` }
  const left = () => l.reduce((a, s) => a + (got[s] === 2 ? 0 : sizes[s]), 0), label = () => all ? 'Stop Saving' : left() ? `Keep Every State (${mb(left())})` : 'Every State Is Saved'
  p.innerHTML = `<h2>Offline</h2><p>Virginia comes with WarPig, and any state you open stays on this computer. So does every election. Tick a state to keep all of it, from its first districts to its census blocks. You can close this window while they\u2019re saved.</p><p class="dim" id="used"></p><div class="row"><button data-a="all"></button><button data-a="none">Remove All but Virginia</button></div><div class="off2" style="margin-top:12px">${l.map(s => `<label data-s="${s}"><input type="checkbox" ${got[s] === 2 || busy.has(s) ? 'checked' : ''} ${s === 'VA' ? 'disabled' : ''}>${STATES[s]}<small>${s === 'VA' ? 'always here' : word(s)}</small></label>`).join('')}</div><p class="dim">Mountains outside Virginia, streets and buildings come from other services, so they\u2019re kept only where you\u2019ve looked.</p>`; used()
  const box = s => p.querySelector(`[data-s=${s}]`), main = p.querySelector('[data-a=all]'), fresh = () => { main.textContent = label(); main.disabled = !all && !left() }; fresh()
  tell = (s, t, on) => { if (!p.isConnected) return; if (!s) return fresh(); const b = box(s); if (!b || s === 'VA') return; b.querySelector('small').textContent = t; if (on !== undefined) { const i = b.querySelector('input'); i.checked = on === 1; i.indeterminate = on === .5; used(); fresh() } }
  for (const s of l) if (got[s] === 1 && s !== 'VA' && !busy.has(s)) box(s).querySelector('input').indeterminate = true
  p.onchange = async e => { const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return; if (e.target.checked) { one(s).catch(x => x.message === 'stopped' || say(x.name === 'QuotaExceededError' ? 'This browser has no room for more' : 'That needs a better connection. Tick it again to carry on')) } else if (busy.has(s)) busy.get(s)(); else { await drop(s); got[s] = 0; tell(s, mb(sizes[s]), 0) } }
  p.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return
    if (a.dataset.a === 'all') { if (all) { all = false; for (const f of busy.values()) f(); fresh() } else { every(l); fresh() } return }
    a.disabled = true; all = false; for (const f of busy.values()) f(); for (const s of l) if (s !== 'VA' && got[s]) { await drop(s); got[s] = 0; tell(s, mb(sizes[s]), 0) } a.disabled = false; fresh(); used()
  }
}
