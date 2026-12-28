// The mint's worker: strikes medals off to the side, so the page never waits for one. What he's looking at goes first.
import { coin, specOf, ready } from './strike.js'
const once = f => { let p; return () => p ??= f() }, art = once(() => fetch(new URL('./art.json', import.meta.url)).then(r => r.json()).catch(() => ({}))), letters = once(() => new FontFace('Head', `url(${new URL('../fonts/head.woff2', import.meta.url)})`).load().then(f => { fonts.add(f); return true }).catch(() => false))
const now = [], later = new Map(), { port1, port2 } = new MessageChannel(); let busy = false, wake = null; port1.onmessage = () => wake()
const breathe = () => new Promise(r => { wake = r; port2.postMessage(0) })   // lets the next request in
self.onmessage = async ({ data: q }) => {
  if (q.sheet) { const c = new OffscreenCanvas(q.sheet.width, q.sheet.height); c.getContext('2d').drawImage(q.sheet, 0, 0); return self.postMessage({ id: q.id, b: await c.convertToBlob({ type: 'image/png' }) }) }
  for (const o of q.list) if (q.soon) { later.delete(o.id); now.push(o) } else later.set(o.id, o); if (!busy) work()
}
async function work() {
  busy = true; const A = await art(); let t = performance.now()
  while (now.length || later.size) {
    const q = now.shift() ?? later.values().next().value, { id, o, n, live } = q; later.delete(id)
    try { if ((o.top || o.foot) && !await letters()) throw 0; if (live) self.postMessage({ id, b: ready(specOf(o, A), n) }); else { const c = coin(specOf(o, A), n).transferToImageBitmap(); self.postMessage({ id, b: c }, [c]) } } catch { self.postMessage({ id, bad: true }) }   // then the page strikes it
    if (performance.now() - t > 8) { await breathe(); t = performance.now() }
  } busy = false
}
