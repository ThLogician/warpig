// Keeps WarPig working without internet. Change VERSION with every release, and DATA only when files in data/ change.
const VERSION = '1.1.1', APP = `app-${VERSION}`, DATA = 'data-1', LAND = 'terrain'
const CORE = ['./', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'fonts/head.woff2', 'fonts/cabin.woff2', 'fonts/cabin-bold.woff2', 'js/levels.json', ...['app', 'model', 'ui', 'side', 'national', 'statemap', 'controls', 'draw', 'plan', 'scores', 'extras', 'topo', 'kit', 'goals', 'course', 'badges', 'play', 'looks'].map(f => `js/${f}.js`), ...['geo', 'maplibre-gl', 'maplibre-gl-worker'].map(f => `lib/${f}.js`)]
const FIRST = ['data/house.json', 'data/states.json', 'data/counties.json', 'data/relief.webp', 'data/seats.json', 'data/lines/VA.json', 'data/lines/VA-history.json', 'data/units/VA.json', 'data/water/VA.json', 'data/towns.json', 'data/terrain/index.json']
self.addEventListener('install', e => e.waitUntil((async () => (await caches.open(APP)).addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))()))
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (![APP, DATA, LAND].includes(k)) await caches.delete(k); await self.clients.claim() })()))
// The rest arrives quietly, once the page has settled: Virginia's data, then its mountains
async function fill() {
  const d = await caches.open(DATA), l = await caches.open(LAND), get = async (box, u) => { if (!await box.match(u)) await box.add(u).catch(() => 0) }
  for (const u of FIRST) await get(d, u)
  const list = await (await d.match('data/terrain/index.json'))?.json() ?? []; for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(k => get(l, `data/terrain/${k}.webp`)))
}
self.addEventListener('message', e => { if (e.data === 'fill') e.waitUntil(fill()); if (e.data === 'go') self.skipWaiting() })
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return
  const mine = u.origin === location.origin, land = u.host === 'tiles.mapterhorn.com' || u.pathname.includes('/data/terrain/') && u.pathname.endsWith('.webp'); if (!mine && !land) return
  e.respondWith((async () => {
    const box = await caches.open(land ? LAND : u.pathname.includes('/data/') ? DATA : APP), hit = await box.match(r, { ignoreSearch: mine }) ?? (r.mode === 'navigate' ? await box.match('./') : null); if (hit) return hit
    const got = await fetch(r); if (got.ok) { const copy = got.clone(); e.waitUntil(box.put(r, copy).catch(() => 0)) } return got
  })())
})
