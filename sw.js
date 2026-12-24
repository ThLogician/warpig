// Keeps WarPig working without internet. Change VERSION with every release, and DATA only when files in data/ change.
const VERSION = '1.5.0', APP = `app-${VERSION}`, DATA = 'data-2', LAND = 'terrain', ROADS = 'streets', MAPS = 'tiles.openfreemap.org'
const CORE = ['./', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', ...['head', 'cabin', 'cabin-bold', 'roboto', 'roboto-medium', 'roboto-italic'].map(f => `fonts/${f}.woff2`), 'js/levels.json', ...['app', 'model', 'ui', 'side', 'national', 'statemap', 'controls', 'draw', 'plan', 'scores', 'extras', 'topo', 'kit', 'goals', 'course', 'badges', 'play', 'looks', 'ask', 'tiles', 'pack', 'shape', 'blocks', 'lean', 'streets', 'rules', 'law', 'houses', 'mvt', 'counts', 'hub', 'icons', 'details', 'prefs', 'backup', 'offline', 'help'].map(f => `js/${f}.js`), ...['geo', 'maplibre-gl', 'maplibre-gl-worker'].map(f => `lib/${f}.js`)]
const START = ['data/votes/H2026.json', 'data/votes/H2024.json', 'data/lines/2026.json']   // what the first screen needs, so it comes with the update itself
const FIRST = [...START, 'data/states.json', 'data/sizes.json', 'data/counties.json', 'data/relief.webp', 'data/seats.json', 'data/lines/VA.json', 'data/lines/VA-history.json', 'data/units/VA.json', 'data/water/VA.json', 'data/towns.json', 'data/people/VA.json', 'data/odds.bin', 'data/shapes/VA.bin', 'data/official/VA.json', ...['c2021', 'upper', 'lower'].map(k => `data/cuts/VA-${k}.bin`), 'data/blocks/VA/i.json', 'data/blocks/VA/ids.bin', 'data/terrain/index.json', ...Array.from({ length: 24 }, (_, i) => `data/votes/H${1976 + 2 * i}.json`)]
self.addEventListener('install', e => e.waitUntil((async () => { const d = await caches.open(DATA); await (await caches.open(APP)).addAll(CORE.map(u => new Request(u, { cache: 'reload' }))); for (const u of START) if (!await d.match(u)) await d.add(u) })()))
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (![APP, DATA, LAND, ROADS].includes(k)) await caches.delete(k); const d = await caches.open(DATA); for (const u of ['data/house.json', 'data/results.json', 'data/results-2026.json', 'data/lines/NY.json']) await d.delete(u); await self.clients.claim() })()))
// The rest arrives quietly, once the page has settled: Virginia's data, its census blocks, then its mountains
async function fill() {
  const d = await caches.open(DATA), l = await caches.open(LAND), get = async (box, u) => { if (!await box.match(u)) await box.add(u).catch(() => 0) }, some = async (box, list) => { for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(u => get(box, u))) }
  for (const u of FIRST) await get(d, u); const read = async u => (await d.match(u))?.json()
  await some(d, ((await read('data/blocks/VA/i.json'))?.chunks ?? []).map((_, i) => `data/blocks/VA/${i}.bin`)); await some(l, (await read('data/terrain/index.json') ?? []).map(k => `data/terrain/${k}.webp`))
}
self.addEventListener('message', e => { if (e.data === 'fill') e.waitUntil(fill()); if (e.data === 'go') self.skipWaiting() })
// Street tiles get a new address every week, so they're kept under one that doesn't change. The newest few thousand stay, and any over a month old is fetched again when there's internet.
let since = 0; const old = r => Date.now() - Date.parse(r.headers.get('date') ?? 0) > 30 * 864e5
async function street(e, r, u) {
  const box = await caches.open(ROADS), part = /\/(\d+)\/(\d+)\/(\d+)\.pbf$/.exec(u.pathname), key = part ? `https://${MAPS}/planet/${part.slice(1).join('/')}` : u.href
  const fresh = async () => { const got = await fetch(r); if (got.ok) { const copy = got.clone(); e.waitUntil((async () => { await box.put(key, copy); if (++since > 150) { since = 0; const all = await box.keys(); for (const k of all.slice(0, Math.max(0, all.length - 3000))) await box.delete(k) } })().catch(() => 0)) } return got }
  const hit = await box.match(key); if (!part) return fresh().catch(x => { if (hit) return hit; throw x }); return hit && (!old(hit) || !navigator.onLine) ? hit : fresh().catch(x => { if (hit) return hit; throw x })
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return; if (u.host === MAPS) return e.respondWith(street(e, r, u))
  const mine = u.origin === location.origin, land = u.host === 'tiles.mapterhorn.com' || u.pathname.includes('/data/terrain/') && u.pathname.endsWith('.webp'); if (!mine && !land) return
  e.respondWith((async () => {
    const box = await caches.open(land ? LAND : u.pathname.includes('/data/') ? DATA : APP), hit = await box.match(r, { ignoreSearch: mine }) ?? (r.mode === 'navigate' ? await box.match('./') : null); if (hit) return hit
    const got = await fetch(r); if (got.ok) { const copy = got.clone(); e.waitUntil(box.put(r, copy).catch(() => 0)) } return got
  })())
})
