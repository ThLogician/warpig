// Keeps WarPig working without internet. Change VERSION with every release, and DATA only when files in data/ change.
const VERSION = '2.2.1', APP = `app-${VERSION}`, DATA = 'data-2', LAND = 'terrain', ROADS = 'streets', MAPS = 'tiles.openfreemap.org'
const CORE = ['./', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', ...['head', 'cabin', 'cabin-bold', 'roboto', 'roboto-medium', 'roboto-italic', 'draft', 'sniglet', 'fell', 'overpass', 'sketch', 'caveat', 'cinzel', 'neon', 'press', 'arcade'].map(f => `fonts/${f}.woff2`), 'js/levels.json', 'js/art.json', ...['app', 'model', 'results', 'ui', 'side', 'cards', 'story', 'charts', 'national', 'statemap', 'controls', 'draw', 'plan', 'scores', 'extras', 'topo', 'kit', 'tops', 'layerfile', 'goals', 'course', 'badges', 'play', 'hall', 'campaign', 'road', 'twists', 'mint', 'looks', 'atelier', 'ask', 'tiles', 'pack', 'shape', 'blocks', 'lean', 'streets', 'rules', 'law', 'houses', 'mvt', 'counts', 'hub', 'icons', 'details', 'prefs', 'backup', 'offline', 'help', 'shade', 'compare', 'atlas', 'mymaps', 'files', 'words', 'tour', 'lock', 'roads', 'legs', 'geo'].map(f => `js/${f}.js`), ...['geo', 'maplibre-gl', 'maplibre-gl-worker'].map(f => `lib/${f}.js`)]
const START = ['data/us.json', 'data/votes/H2026.json', 'data/votes/H2024.json', 'data/lines/2026.json']   // what the first screen needs, so it comes with the update itself
const FIRST = [...START, 'data/flat/120.json', 'data/flat/119.json', 'data/sizes.json', 'data/counties.json', 'data/relief.webp', 'data/seats.json', 'data/puzzle.json', ...['plain', 'blue', 'paper', 'atlas', 'metro', 'chalk', 'water', 'marble', 'glass', 'wood', 'mint', 'va', 'autumn', 'night', 'news', 'arcade', 'quilt'].map(k => `data/looks/${k}.webp`), 'data/lines/VA.json', 'data/lines/VA-history.json', 'data/units/VA.json', 'data/water/VA.json', 'data/towns.json', 'data/people/VA.json', 'data/more/VA.json', 'data/roads/VA.bin', 'data/new/VA.json', 'data/votes/c/S2026.json', 'data/tribal.json', 'data/odds.bin', 'data/shapes/VA.bin', 'data/official/VA.json', ...['c2021', 'upper', 'lower'].map(k => `data/cuts/VA-${k}.bin`), 'data/blocks/VA/i.json', 'data/blocks/VA/ids.bin', 'data/terrain/index.json']
// Two bundles, each in one download: every election and Virginia's older lines, then the state legislatures. A bundle's mark changes when what's in it does
const BUNDLES = [['data/all.json', 'all-1'], ['data/leg/all.json', 'leg-1']]
// Newer Chromes can take the page and the app's own files straight from the cache, without waking this helper first
const straight = e => { try { const at = new URL('./', self.location).pathname, from = { source: { cacheName: APP } }; return Promise.resolve(e.addRoutes([{ condition: { requestMode: 'navigate', urlPattern: new URLPattern({ pathname: at, search: '' }) }, ...from }, { condition: { urlPattern: new URLPattern({ pathname: `${at}:part(js|css|lib|fonts)/*` }) }, ...from }])).catch(() => 0) } catch { /* it can't */ } }
self.addEventListener('install', e => (straight(e), e.waitUntil((async () => { const d = await caches.open(DATA); await (await caches.open(APP)).addAll(CORE.map(u => new Request(u, { cache: 'reload' }))); for (const u of START) if (!await d.match(u)) await d.add(u) })())))
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (![APP, DATA, LAND, ROADS].includes(k)) await caches.delete(k); const d = await caches.open(DATA); for (const u of ['data/house.json', 'data/results.json', 'data/results-2026.json', 'data/lines/NY.json']) await d.delete(u); if (!await d.match('data/more/VA.json')) for (const u of ['data/sizes.json', 'data/towns.json']) await d.delete(u); if (!await d.match('data/new/VA.json')) for (const u of ['data/sizes.json', 'data/votes/c/S2026.json', ...['LA', 'MD', 'MS', 'NM', 'SC', 'VT'].map(s => `data/new/${s}.json`)]) await d.delete(u); if (!await d.match('data/leg/i.json')) { for (const u of ['data/sizes.json', 'data/votes/story.json']) await d.delete(u); await d.add('data/votes/story.json').catch(() => 0) } await self.clients.claim() })()))
// The rest arrives quietly, once the page has settled: Virginia's data, its census blocks, then its mountains
let quit = new AbortController()   // a new version is waiting, and it can't take over until this one has nothing left to do
async function fill(more) {
  const { signal } = quit, d = await caches.open(DATA), l = await caches.open(LAND), get = async (box, u) => { if (!signal.aborted && !await box.match(u)) await box.add(new Request(u, { signal })).catch(() => 0) }, some = async (box, list) => { for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(u => get(box, u))) }
  for (const u of FIRST) await get(d, u); const read = async u => (await d.match(u))?.json()
  for (const [from, mark] of BUNDLES) if (!signal.aborted && !await d.match(mark)) {
    const got = await fetch(from, { cache: 'reload', signal }).catch(() => null), all = got?.ok ? Object.entries(await got.json().catch(() => ({}))) : []; for (let i = 0; i < all.length && !signal.aborted; i += 24) await Promise.all(all.slice(i, i + 24).map(([u, v]) => d.put(u, new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } }))))
    if (all.length && !signal.aborted) await d.put(mark, new Response('1'))
  }
  await some(d, ['L-2022', 'L-2022x', 'U-2022', 'U-2022x'].map(k => `data/leg/flat/${k}.json`))   // today's legislatures on the national map
  await some(d, ((await read('data/blocks/VA/i.json'))?.chunks ?? []).map((_, i) => `data/blocks/VA/${i}.bin`)); await some(l, (await read('data/terrain/index.json') ?? []).map(k => `data/terrain/${k}.webp`))
  if (more) await some(d, Object.keys(await read('data/sizes.json') ?? {}).flatMap(s => [`data/lines/${s}.json`, `data/water/${s}.json`]))   // a state he has never opened then opens like any other
}
self.addEventListener('message', e => { if (e.data === 'fill' || e.data === 'fill more') e.waitUntil(fill(e.data !== 'fill')); if (e.data === 'halt') { quit.abort(); quit = new AbortController(); e.waitUntil(still().then(() => e.source?.postMessage('still'))) } if (e.data === 'go') self.skipWaiting() })
// If the page asks for something at the very moment this helper is being replaced, Chrome starts it up again and the new version is left waiting for minutes. So the page holds back until nothing has been asked for in a while
let busy = 0, asked = 0; const still = async () => { for (let i = 0; i < 50 && (busy || Date.now() - asked < 350); i++) await new Promise(r => setTimeout(r, 50)) }
// Street tiles get a new address every week, so they're kept under one that doesn't change. The newest few thousand stay, and any over a month old is fetched again when there's internet.
let since = 0; const old = r => Date.now() - Date.parse(r.headers.get('date') ?? 0) > 30 * 864e5
async function street(e, r, u) {
  const box = await caches.open(ROADS), part = /\/(\d+)\/(\d+)\/(\d+)\.pbf$/.exec(u.pathname), key = part ? `https://${MAPS}/planet/${part.slice(1).join('/')}` : u.href
  const fresh = async () => { const got = await fetch(r); if (got.ok) { const copy = got.clone(); e.waitUntil((async () => { await box.put(key, copy); if (++since > 150) { since = 0; const all = await box.keys(); for (const k of all.slice(0, Math.max(0, all.length - 3000))) await box.delete(k) } })().catch(() => 0)) } return got }
  const hit = await box.match(key); if (!part) return fresh().catch(x => { if (hit) return hit; throw x }); return hit && (!old(hit) || !navigator.onLine) ? hit : fresh().catch(x => { if (hit) return hit; throw x })
}
// Mountains have a spare. If Mapterhorn doesn't answer, the same land comes from the Terrain Tiles on AWS: four small squares make one of its large ones. Those aren't kept, so Mapterhorn's sharper ones fill in later
const SPARE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium'; let down = 0
async function spare(u) {
  const [z, x, y] = /\/(\d+)\/(\d+)\/(\d+)\.webp$/.exec(u.pathname).slice(1).map(Number), c = new OffscreenCanvas(512, 512), g = c.getContext('2d')
  await Promise.all([0, 1, 2, 3].map(async i => { const r = await fetch(`${SPARE}/${z + 1}/${2 * x + (i & 1)}/${2 * y + (i >> 1)}.png`); if (!r.ok) throw Error('no terrain'); g.drawImage(await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), (i & 1) * 256, (i >> 1) * 256) }))
  self.clients.matchAll().then(l => l.forEach(p => p.postMessage('spare'))); return new Response(await c.convertToBlob({ type: 'image/png' }), { headers: { 'content-type': 'image/png' } })
}
async function heights(r, u) {
  if (Date.now() < down) return spare(u).catch(() => fetch(r)); let late
  try { const got = await Promise.race([fetch(r), new Promise((_, no) => { late = setTimeout(() => no(Error('slow')), 9000) })]); if (got.status < 500 && got.status !== 429) return got; throw Error(got.status) } catch (x) { if (!navigator.onLine || r.signal?.aborted) throw x; down = Date.now() + 6e4; return spare(u) } finally { clearTimeout(late) }
}
const boxes = {}, boxOf = name => boxes[name] ??= caches.open(name)
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); asked = Date.now(); if (r.method !== 'GET' || r.cache === 'no-store') return; const answer = p => { const done = () => { busy--; asked = Date.now() }; busy++; p.then(done, done); e.respondWith(p) }; if (u.host === MAPS) return answer(street(e, r, u))
  const mine = u.origin === location.origin, land = u.host === 'tiles.mapterhorn.com' || u.pathname.includes('/data/terrain/') && u.pathname.endsWith('.webp'); if (!mine && !land) return
  answer((async () => {
    const name = land ? LAND : u.pathname.includes('/data/') ? DATA : APP, box = await boxOf(name), key = mine ? u.origin + u.pathname : r.url, hit = await box.match(key) ?? (r.mode === 'navigate' ? await box.match('./') : null); if (hit) return hit   // by its exact address: looking past the ?part would mean going through every file there is
    const got = await (name === DATA ? fetch(r.url, { cache: 'no-store' }) : mine ? fetch(r) : heights(r, u)); if (got.ok && (mine || got.url)) { const copy = got.clone(); e.waitUntil(box.put(key, copy).catch(() => 0)) } return got
  })())
})
