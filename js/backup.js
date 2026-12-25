// Copies of everything he has made, in a folder he picks. Chrome lets a page keep writing there. Safari and Firefox don't, so there WarPig reminds him to save a file.
import { S, maps, charts, bits, play, keep } from './model.js'
import { esc, save, say, chip } from './ui.js'
export const can = 'showDirectoryPicker' in window
const DAY = 864e5, day = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA'), RW = { mode: 'readwrite' }
export async function everything() { return JSON.stringify({ app: 'warpig', version: 1, saved: new Date().toISOString(), maps: await maps.all(), margins: S.margins, set: { ...S.set, hub: undefined }, dates: S.dates, charts: (await charts.all()).map(({ u, r, ...c }) => c), layers: await (await import('./layerfile.js')).shelf.pack(), tones: S.tones, play }) }
export async function toFile() { save(`WarPig backup ${day()}.json`, await everything(), 'application/json'); await bits.put('backed', Date.now()).catch(() => 0); chip(null) }
let folder, writing = null, timer = 0, dirty = false
const get = async () => folder ??= await bits.get('folder').catch(() => null)
export async function state() { const f = await get(); if (!f) return 'off'; try { return await f.queryPermission(RW) === 'granted' ? 'on' : 'paused' } catch { return 'paused' } }
// The newest copy always has the same name. One more stays for each day he works, for the last 30 of them.
async function write() {
  dirty = false; clearTimeout(timer); timer = 0; const f = await get(), body = await everything(), put = async n => { const w = await (await f.getFileHandle(n, { create: true })).createWritable(); await w.write(body); await w.close() }
  await put('WarPig backup.json'); await put(`WarPig backup ${day()}.json`); await bits.put('backed', Date.now())
  const old = []; for await (const [n, h] of f.entries()) if (h.kind === 'file' && /^WarPig backup \d{4}-\d\d-\d\d\.json$/.test(n)) old.push(n); for (const n of old.sort().slice(0, -30)) await f.removeEntry(n).catch(() => 0)
}
export const now = () => writing ??= write().catch(e => { dirty = true; if (e?.name === 'NotFoundError') { say('The backup folder is gone. Pick another one in Settings'); throw e } throw e }).finally(() => { writing = null })
export async function choose() { let f; try { f = await showDirectoryPicker({ id: 'warpig', startIn: 'documents', ...RW }) } catch (e) { if (e.name === 'AbortError') return false; throw e } folder = f; await bits.put('folder', f); await now(); return true }
export async function resume() { const f = await get(); if (f && await f.requestPermission(RW) === 'granted') { chip(null); await now(); say('Backups are on again'); return true } return false }
export async function stop() { folder = null; await bits.del('folder'); clearTimeout(timer) }
// After a drawing is saved: half a minute later, or as soon as he looks away
export async function begin() {
  const later = () => { dirty = true; if (!timer) timer = setTimeout(async () => { timer = 0; if (dirty && await state() === 'on') now().catch(() => 0) }, 3e4) }; addEventListener('stored', later); addEventListener('played', later)
  document.addEventListener('visibilitychange', async () => { if (document.hidden && dirty && await state() === 'on') now().catch(() => 0) })
  const s = await state(), last = await bits.get('backed').catch(() => 0) ?? 0, list = (await maps.all().catch(() => [])).filter(m => !m.ch || m.medal), fresh = list.filter(m => m.updated > last).length; if (!fresh) return
  if (s === 'paused') chip('Backups are paused', 'Turn On', () => resume().catch(() => say('That folder didn\u2019t open. Pick it again in Settings'))); else if (s === 'on') now().catch(() => 0)
  else if (!can && Date.now() - Math.max(last, Math.min(...list.map(m => m.created ?? Date.now()))) > 7 * DAY && Date.now() - (S.nagged ?? 0) > 3 * DAY) { S.nagged = Date.now(); keep(); chip(`${fresh} ${fresh === 1 ? 'drawing has' : 'drawings have'} changed since your last backup`, 'Save a File', toFile) }
}
const ago = t => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 1440 ? `${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? 'hour' : 'hours'} ago` : new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) }
export async function page(p, again) {   // its page in Settings
  const s = await state(), last = await bits.get('backed').catch(() => 0), f = await get(); if (p.dataset.at !== 'backup') return
  const auto = !can ? '<p>This browser can\u2019t save to a folder by itself, so WarPig reminds you once a week if a drawing has changed. Chrome can do it for you.</p>' : s === 'off' ? '<p>Pick a folder, and WarPig keeps a copy of everything there: your drawings, results maps, medals and settings. A folder inside Google Drive or iCloud keeps them safe if this computer is lost.</p><div class="row"><button class="go1" data-b="pick">Pick a Folder\u2026</button></div>' : `<p>Copies go to <b>${esc(f.name)}</b>${s === 'on' ? ', by themselves, whenever a drawing changes.' : '. Chrome needs your OK again before it writes there. If it offers \u201CAllow on every visit,\u201D choose that and it won\u2019t ask again.'}</p><div class="row">${s === 'on' ? '<button class="go1" data-b="now">Back Up Now</button>' : '<button class="go1" data-b="on">Turn Back On</button>'}<button data-b="pick">Change Folder\u2026</button><button data-b="off">Stop</button></div>`
  p.innerHTML = `<h2>Backups</h2><h3>Automatic</h3>${auto}<p class="dim">Last backup: ${ago(last)}</p><h3>By hand</h3><p>One file holds everything. Open it on any computer to bring it all over.</p><div class="row"><button data-b="file">Save Everything to a File</button><button data-b="open">Open a Backup File\u2026</button></div><p class="dim">WarPig also keeps a copy of each drawing for every day you work on it. They\u2019re under Map Actions, Earlier Versions.</p>`
  p.onclick = async e => {
    const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return; try {
      if (b === 'pick') { if (await choose()) say('Backups are on') } else if (b === 'now') { await now(); say('Saved a copy') } else if (b === 'on') await resume(); else if (b === 'off') await stop(); else if (b === 'file') await toFile(); else if (b === 'open') return document.getElementById('file').click()
    } catch (x) { say(x?.name === 'NotAllowedError' ? 'Chrome didn\u2019t allow that folder. Try one inside Documents' : 'That didn\u2019t work. Try another folder') } again()
  }
}
