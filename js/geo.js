// This one runs inside the map library's own worker. It fetches a state's water there and unpacks it there, so the page never has to carry all those points across.
// geo://water/VA gives data/water/VA.json as GeoJSON. Each lake and river mouth gets w, how wide it is in degrees: twice its area over the length of its edge
const un = (r, q) => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) o.push([(x += r[i]) / q, (y += r[i + 1]) / q]); return o }
function wide(rings) {
  let area = 0, edge = 0; const r = rings[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) area += r[j][0] * r[i][1] - r[i][0] * r[j][1]
  for (const r of rings) for (let i = 1; i < r.length; i++) edge += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); return 2 * Math.abs(area) / (edge || 1)
}
self.addProtocol('geo', async ({ url }, { signal }) => {
  const r = await fetch(new URL(`../data/water/${url.split('/').pop()}.json`, location.href), { signal }); if (!r.ok) throw Error(url); const w = await r.json()
  const features = w.p.map(p => { const coordinates = p.map(r => un(r, w.q)); return { type: 'Feature', properties: { w: wide(coordinates) }, geometry: { type: 'Polygon', coordinates } } }).concat(w.l.map(([n, r]) => ({ type: 'Feature', properties: { n }, geometry: { type: 'LineString', coordinates: un(r, w.q) } })))
  return { data: Object.defineProperty({ type: 'FeatureCollection' }, 'features', { value: features }) }   // the library sends what it loaded back to the page, where nobody needs it. It leaves out a property that can't be listed
})
