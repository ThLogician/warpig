// Which states work without internet. Virginia comes with the app, and any state he opens is kept. This list adds whole states, census blocks included, or lets them go.
import { S, STATES, load } from './model.js'
import { num, say } from './ui.js'
export const DATA = 'data-2'
export const light = s => [`data/lines/${s}.json`, `data/units/${s}.json`, `data/water/${s}.json`, `data/shapes/${s}.bin`, `data/official/${s}.json`, `data/blocks/${s}/i.json`, `data/people/${s}.json`, ...(S.set.hub ? [`data/recent/${s}.json`] : [])]
const mb = b => b < 1e6 ? '<1 MB' : `${num(b / 1e6)} MB`
async function files(c, s, get) {   // everything one state is made of, once its two lists are here
  const read = async u => (await (await c.match(u) ?? (get ? (await c.add(u), await c.match(u)) : null))?.json()) ?? null, l = light(s), o = await read(`data/official/${s}.json`), b = await read(`data/blocks/${s}/i.json`)
  return { list: [...l, ...Object.keys(o ?? {}).filter(k => o[k].b).map(k => `data/cuts/${s}-${k}.bin`), ...(b ? [`data/blocks/${s}/ids.bin`, ...b.chunks.map((_, i) => `data/blocks/${s}/${i}.bin`)] : [])], known: !!(o && b) }
}
const have = async (keys, c, s) => { if (!keys.has(`data/units/${s}.json`)) return 0; const { list, known } = await files(c, s); return known && list.every(u => keys.has(u)) ? 2 : 1 }
const busy = new Map()
async function add(s, tell) {
  const c = await caches.open(DATA), { list } = await files(c, s, true); let n = 0, at = 0, stop = false; busy.set(s, () => { stop = true })
  const some = async () => { while (at < list.length && !stop) { const u = list[at++]; if (!await c.match(u)) await c.add(u); tell(++n / list.length) } }; try { await Promise.all([some(), some(), some(), some(), some()]); if (stop) throw Error('stopped') } finally { busy.delete(s) }
}
async function drop(s) { const c = await caches.open(DATA); for (const r of await c.keys()) { const u = new URL(r.url).pathname; if (new RegExp(`/data/(?:(?:lines|units|water|shapes|official|people|recent)/${s}\\.\\w+|cuts/${s}-.*|blocks/${s}/.*)$`).test(u)) await c.delete(r) } }
export async function page(p) {
  let c, keys, sizes; try { c = await caches.open(DATA); const root = new URL('./', document.baseURI).pathname; keys = new Set((await c.keys()).map(r => new URL(r.url).pathname.replace(root, ''))); sizes = await load('data/sizes.json') } catch { p.innerHTML = '<h2>Offline</h2><p>This browser isn\u2019t letting WarPig keep files. Install it as an app, or use a normal window.</p>'; return }
  const l = Object.keys(STATES), got = Object.fromEntries(await Promise.all(l.map(async s => [s, await have(keys, c, s)]))); if (p.dataset.at !== 'offline') return
  const word = s => got[s] === 2 ? 'saved' : got[s] ? `partly, ${mb(sizes[s])}` : mb(sizes[s]), used = async () => { const q = await navigator.storage?.estimate?.().catch(() => null); const e = p.querySelector('#used'); if (e && q) e.textContent = `WarPig is using ${mb(q.usage)}. This browser allows up to ${num(q.quota / 1e9)} GB.` }
  p.innerHTML = `<h2>Offline</h2><p>Virginia comes with WarPig, and any state you open stays on this computer. Tick a state to keep all of it, down to the census blocks.</p><p class="dim" id="used"></p><div class="row"><button data-a="all">Keep Every State (${mb(l.reduce((a, s) => a + (got[s] === 2 ? 0 : sizes[s]), 0))})</button><button data-a="none">Remove All but Virginia</button></div><div class="off2" style="margin-top:12px">${l.map(s => `<label data-s="${s}"><input type="checkbox" ${got[s] === 2 ? 'checked' : ''} ${s === 'VA' ? 'disabled' : ''}>${STATES[s]}<small>${s === 'VA' ? 'always here' : word(s)}</small></label>`).join('')}</div><p class="dim">Mountains outside Virginia, streets and buildings come from other services, so they\u2019re kept only where you\u2019ve looked.</p>`; used()
  const box = s => p.querySelector(`[data-s=${s}]`), small = (s, t) => { const e = box(s)?.querySelector('small'); if (e) e.textContent = t }; for (const s of l) if (got[s] === 1) box(s).querySelector('input').indeterminate = s !== 'VA'
  const one = async s => { try { await add(s, f => small(s, `${Math.floor(f * 100)}%`)); got[s] = 2; const i = box(s)?.querySelector('input'); if (i) { i.checked = true; i.indeterminate = false } small(s, 'saved') } catch (e) { got[s] = 1; small(s, e.message === 'stopped' ? 'stopped' : 'didn\u2019t finish'); const i = box(s)?.querySelector('input'); if (i) { i.checked = false; i.indeterminate = true } throw e } finally { used() } }
  p.onchange = async e => { const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return; if (e.target.checked) { one(s).catch(x => x.message === 'stopped' || say('That needs a better connection. Tick it again to carry on')) } else if (busy.has(s)) busy.get(s)(); else { await drop(s); got[s] = 0; small(s, mb(sizes[s])); used() } }
  p.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return; a.disabled = true
    if (a.dataset.a === 'all') { let miss = 0; for (const s of l) if (got[s] !== 2) { if (!p.isConnected) return; await one(s).catch(() => { miss++ }) } say(miss ? `${miss} ${miss === 1 ? 'state' : 'states'} didn\u2019t finish. Try again when the connection is better` : 'Every state now works without internet') } else { for (const s of l) if (s !== 'VA' && got[s]) { await drop(s); got[s] = 0; const i = box(s)?.querySelector('input'); if (i) i.checked = i.indeterminate = false; small(s, mb(sizes[s])) } used() } a.disabled = false
  }
}
