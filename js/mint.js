// Medals anywhere in the page: <w-coin k a g s z t top foot live>. k: the metal, a: its picture, g: the ground, s: the size. strike.js makes them, in a worker (smith.js), and each one only once.
import { load, bits, VERSION } from './model.js'
import { coin as strike, specOf, ready, shine, lamp } from './strike.js'
export { specOf }
export const coin = (spec, size, ratio = Math.min(3, devicePixelRatio || 1)) => strike(spec, Math.round(size * ratio))
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, made = new Map(), turning = new Map(), asked = new Map(), density = most => Math.min(most, devicePixelRatio || 1)
// ---- the worker, or the page itself where a worker can't draw ----
let smith = null, alone = typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined'
const deliver = (id, b) => { const w = asked.get(id); asked.delete(id); w?.ok(b) }
function hire() {
  smith = new Worker(new URL('./smith.js', import.meta.url), { type: 'module' }); smith.onmessage = ({ data: d }) => d.bad ? byHand(d.id, asked.get(d.id).q) : deliver(d.id, d.b)
  smith.onerror = () => { alone = true; smith?.terminate(); smith = null; for (const [id, w] of [...asked]) w.q ? byHand(id, w.q) : deliver(id, null) }
}
const line = []; let busy = 0
const byHand = (id, q) => { line.push([id, q]); busy ||= requestAnimationFrame(work) }
async function work() { const A = await load('js/art.json').catch(() => ({})), t = performance.now(); while (line.length && performance.now() - t < 11) { const [id, { o, n, live }] = line.shift(); if (o.top || o.foot) await document.fonts.load('18px Head').catch(() => 0); deliver(id, live ? ready(specOf(o, A), n) : strike(specOf(o, A), n)) } busy = line.length ? requestAnimationFrame(work) : 0 }
// soon: he's looking at the place where it goes
function get(q, soon) {
  const was = asked.get(q.id); if (was && (was.soon || !soon)) return was.p; const w = was ?? { q }; w.soon = soon; w.p ??= new Promise(r => { w.ok = r }).then(b => { if (b?.lamp) lamp(b.lamp); if (b) q.live ? hold(q.id, b) : keep(q.id, b); return b }); asked.set(q.id, w)
  if (alone) { if (!was) byHand(q.id, q) } else { if (!smith) hire(); smith.postMessage({ soon, list: [q] }) } return w.p
}
const hold = (id, C) => { turning.delete(id); turning.set(id, C); if (turning.size > 6) turning.delete(turning.keys().next().value) }   // the last few big ones, with everything it takes to turn them
const keep = (id, pic, x = 0, y = 0) => { made.set(id, { pic, x, y }); if (made.size > 700) made.delete(made.keys().next().value) }
const KEYS = ['k', 'a', 'g', 'z', 't', 'top', 'foot'], order = (o, live) => { const s = +o.s || 40, n = live ? Math.max(110, Math.round(s * density(1.6))) : Math.round(s * density(2)); return { id: (live ? 'live|' : '') + KEYS.map(k => o[k] ?? '').join('|') + '|' + n, o, n, live } }
// ---- every medal a screen can show, struck in a quiet moment and kept in the browser as one picture, so that next time none has to be struck ----
let stocked = null; export async function stock(html) {
  const list = new Map(); for (const [, a] of html.matchAll(/<w-coin ([^>]*)>/g)) { const live = / live\b/.test(a), q = order(Object.fromEntries([...a.matchAll(/(\w+)="([^"]*)"/g)].map(m => [m[1], m[2]])), live); if (!live) list.set(q.id, q); else if (!turning.has(q.id)) get(q, false) }
  if (stocked === null) { stocked = await bits.get('coins').catch(() => null) ?? {}; if (stocked.v === VERSION) { const pic = await createImageBitmap(stocked.b).catch(() => null); if (pic) for (const [id, x, y] of stocked.at) if (!made.has(id)) keep(id, pic, x, y) } }
  const fresh = [...list.values()].filter(q => !made.has(q.id)); if (!fresh.length) return 0; await Promise.all(fresh.map(q => get(q, false))); if (alone) return fresh.length
  const all = [...list.values()].filter(q => made.has(q.id)).sort((a, b) => a.n - b.n), at = [], W = 1400; let x = 0, y = 0, tall = 0; for (const q of all) { if (x + q.n > W) { x = 0; y += tall; tall = 0 } at.push([q.id, x, y]); x += q.n; tall = q.n }
  const c = new OffscreenCanvas(W, y + tall), g = c.getContext('2d'); all.forEach((q, i) => { const m = made.get(q.id); g.drawImage(m.pic, m.x, m.y, q.n, q.n, at[i][1], at[i][2], q.n, q.n) }); const pic = c.transferToImageBitmap(), b = await new Promise(r => { asked.set('sheet', { ok: r }); smith.postMessage({ sheet: pic, id: 'sheet' }, [pic]) }); if (b) await bits.put('coins', { v: VERSION, at, b }).catch(() => 0); return fresh.length
}
// ---- the element ----
let burst = 0   // a long page fills in what's on the screen first, and the rest as he scrolls
const seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); e.target.come() } }, { rootMargin: '240px' })
customElements.define('w-coin', class extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return; const o = this.o = Object.fromEntries([...this.attributes].map(a => [a.name, a.value])), s = +o.s || 40, q = this.q = order(o, 'live' in o), c = this.pic = document.createElement('canvas'); this.style.width = this.style.height = `${s}px`; this.setAttribute('aria-hidden', 'true'); c.width = c.height = q.n; this.append(c)
    const m = made.get(q.id), C = turning.get(q.id); C ? this.turn(C) : m && burst < innerWidth * innerHeight / 24000 ? this.show(m, burst++ || requestAnimationFrame(() => { burst = 0 })) : seen.observe(this)   // one that's been struck before appears at once
  }
  disconnectedCallback() { seen.unobserve(this); this.stop?.() }
  async come() { const m = made.get(this.q.id); if (m) return this.show(m); const b = await get(this.q, true); if (!b || !this.isConnected) return; if (!this.q.live) return this.show(made.get(this.q.id) ?? { pic: b, x: 0, y: 0 }); this.turn(b) }
  show({ pic, x, y }) { const n = this.q.n; this.pic.getContext('2d').drawImage(pic, x, y, n, n, 0, 0, n, n); this.classList.add('up') }
  // The big ones turn a little toward the pointer, and the light moves across them
  turn(C) {
    const { n } = this.q, x = this.pic.getContext('2d'), im = new ImageData(n, n), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, host = this.closest('dialog,.win,section') ?? this; let want = [0, 0], at = calm ? [0, 0] : [-1.1, -.5], id = 0
    const light = () => { shine(C, im.data, ...at); x.putImageData(im, 0, 0) }; light(); this.classList.add('up'); if (calm) return
    const step = () => { at = at.map((v, i) => v + (want[i] - v) * .16); light(); this.pic.style.transform = `perspective(700px) rotateX(${(at[1] * -9).toFixed(2)}deg) rotateY(${(at[0] * 11).toFixed(2)}deg)`; id = Math.abs(want[0] - at[0]) + Math.abs(want[1] - at[1]) > .01 ? requestAnimationFrame(step) : 0 }, go = (a, b) => { want = [a, b]; id ||= requestAnimationFrame(step) }
    const move = e => { const r = this.getBoundingClientRect(); go(clamp((e.clientX - r.x - r.width / 2) / 260, -1, 1), clamp((e.clientY - r.y - r.height / 2) / 260, -1, 1)) }
    host.addEventListener('pointermove', move, { passive: true }); this.stop = () => { cancelAnimationFrame(id); host.removeEventListener('pointermove', move) }; go(0, 0)
  }
})
const q = v => String(v).replace(/[&"<>]/g, c => `&#${c.charCodeAt(0)};`)
export const coinHTML = (k, s, a, o = {}) => `<w-coin k="${k}" s="${s}"${a ? ` a="${a}"` : ''}${Object.entries(o).map(([n, v]) => v === true ? ` ${n}` : v || v === 0 ? ` ${n}="${q(v)}"` : '').join('')}></w-coin>`
