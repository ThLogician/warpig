// Opens shapes saved by Dave's and by mapping programs, as plain longitude and latitude: GeoJSON, TopoJSON, shapefiles (zipped or loose), KML and KMZ.
// Everything is read here, in the browser. No file leaves the computer.
import { feature } from '../lib/geo.js'
import { bits, STATES } from './model.js'
const bad = m => { throw Error(m) }, base = n => n.split(/[\\/]/).pop().replace(/\.[^.]*$/, ''), kind = n => /\.([^.\\/]+)$/.exec(n)?.[1].toLowerCase() ?? '', words = (b, e) => new TextDecoder(e).decode(b)

// ---- zip ----
export function unzip(buf) {   // each file inside, opened only when it's wanted
  const v = new DataView(buf), n = buf.byteLength, out = []; let e = n - 22; while (e >= 0 && e > n - 65600 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) bad('The zip file is damaged, or only part of it was saved.')
  for (let i = v.getUint16(e + 10, true), at = v.getUint32(e + 16, true); i-- > 0 && at + 46 <= n && v.getUint32(at, true) === 0x02014b50;) {
    const flag = v.getUint16(at + 8, true), how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), full = v.getUint32(at + 24, true), a = v.getUint16(at + 28, true), from = v.getUint32(at + 42, true), name = words(new Uint8Array(buf, at + 46, a), flag & 2048 ? 'utf-8' : 'windows-1252')
    if (!name.endsWith('/') && !/(^|\/)(__MACOSX\/|\.)/.test(name)) out.push({ name, open: async () => {
      if (flag & 1) bad('The zip file has a password.'); if (full > 5e8) bad('A file inside it is too big to open here.'); const s = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), z = buf.slice(s, s + size); if (!how) return z; if (how !== 8) bad('It was zipped in a way WarPig can\u2019t open. Zip it again with your computer\u2019s own zip.')
      return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().catch(() => bad('The zip file is damaged, or only part of it was saved.'))
    } }); at += 46 + a + v.getUint16(at + 30, true) + v.getUint16(at + 32, true)
  }
  return out
}

// ---- shapefiles: .shp has the shapes, .dbf the names, .prj what its numbers mean ----
const turn = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[i][0] - r[j][0]) * (r[i][1] + r[j][1]); return s }   // above zero when it runs clockwise
const holds = (r, [x, y]) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit }
function nest(rings) {   // outer edges run clockwise, and each hole goes with the smallest one around it
  const l = rings.filter(r => r.length > 3).map(r => ({ r, s: turn(r) })), out = l.filter(x => x.s > 0).sort((a, b) => a.s - b.s).map(x => [x.r]); if (!out.length) return l.map(x => [x.r])
  for (const { r, s } of l) if (s <= 0) { const o = out.length > 1 ? out.find(p => holds(p[0], [(r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2])) : out[0]; o ? o.push(r) : out.push([r]) } return out
}
function shp(buf) {
  const v = new DataView(buf); if (buf.byteLength < 100 || v.getInt32(0) !== 9994) bad('The .shp file is damaged.')
  const I = i => v.getInt32(i, true), F = i => v.getFloat64(i, true), run = (at, n) => { const a = new Array(n); for (let i = 0; i < n; i++, at += 16) a[i] = [F(at), F(at + 8)]; return a }, out = []
  for (let at = 100; at + 12 <= buf.byteLength;) {
    const s = at + 8, t = I(s) % 10, all = I(s); at = s + v.getInt32(at + 4) * 2; if (at > buf.byteLength || at <= s) break
    if (all > 28 || !t) out.push(null); else if (t === 1) out.push({ type: 'Point', coordinates: [F(s + 4), F(s + 12)] }); else if (t === 8) out.push({ type: 'MultiPoint', coordinates: run(s + 40, I(s + 36)) })
    else { const k = I(s + 36), n = I(s + 40), p = s + 44 + k * 4, rings = []; for (let i = 0; i < k; i++) { const a = I(s + 44 + i * 4), b = i + 1 < k ? I(s + 48 + i * 4) : n; rings.push(run(p + a * 16, b - a)) } out.push(t === 3 ? { type: 'MultiLineString', coordinates: rings.filter(r => r.length > 1) } : { type: 'MultiPolygon', coordinates: nest(rings) }) }
  } return out
}
function dbf(buf, cpg) {
  const v = new DataView(buf), n = v.getUint32(4, true), head = v.getUint16(8, true), size = v.getUint16(10, true), F = [], raw = new Uint8Array(buf); let at = 1; for (let i = 32; i + 32 <= head && raw[i] !== 13; i += 32) { let e = i; while (e < i + 11 && raw[e]) e++; F.push({ n: words(raw.subarray(i, e)), t: String.fromCharCode(raw[i + 11]), at, l: raw[i + 16] }); at += raw[i + 16] }
  const c = (cpg ?? '').trim().toLowerCase(), said = /1252|ansi/.test(c) ? 'windows-1252' : /8859-?1$/.test(c) ? 'iso-8859-1' : /125\d/.exec(c) ? 'windows-' + /125\d/.exec(c)[0] : 'utf-8'; let enc = said; try { new TextDecoder(said, { fatal: true }).decode(raw.subarray(head)) } catch { enc = 'windows-1252' } const d = new TextDecoder(enc), rows = []
  for (let i = 0; i < n && head + (i + 1) * size <= raw.length + 1; i++) { const o = {}; for (const f of F) { const s = d.decode(raw.subarray(head + i * size + f.at, head + i * size + f.at + f.l)).replace(/\0/g, '').trim(); o[f.n] = /[NF]/.test(f.t) ? s && Number.isFinite(+s) ? +s : null : f.t === 'L' ? /[YyTt]/.test(s) : s } rows.push(o) } return rows
}

// ---- from the flat grids surveyors and states use, back to longitude and latitude (formulas: J. P. Snyder, Map Projections: A Working Manual, USGS, 1987) ----
const R = Math.PI / 180, { sin, cos, tan, atan, atan2, asin, sqrt, exp, log, abs, PI } = Math
export function grid(o) {   // o: which projection, and its numbers. Gives back a function from [x, y] to [longitude, latitude]
  const { a, f, k = 1, lat0 = 0, lon0 = 0, lat1, lat2, fe = 0, fn = 0, unit = 1 } = o, e2 = f ? 2 * f - f * f : 0, e = sqrt(e2), S = v => (1 - e * v) / (1 + e * v)
  const m = p => cos(p) / sqrt(1 - e2 * sin(p) ** 2), t = p => tan(PI / 4 - p / 2) / S(sin(p)) ** (e / 2), back = t => { let p = PI / 2 - 2 * atan(t); for (let i = 0; i < 12; i++) p = PI / 2 - 2 * atan(t * S(sin(p)) ** (e / 2)); return p }, flat = g => ([x, y]) => { const [l, p] = g(x * unit - fe, y * unit - fn); return [(l / R + lon0 + 540) % 360 - 180, p / R] }
  if (o.kind === 'web') return flat((x, y) => [x / a, PI / 2 - 2 * atan(exp(-y / a))])
  if (o.kind === 'merc') { const q = a * (lat1 === undefined ? k : m(lat1 * R)); return flat((x, y) => [x / q, back(exp(-y / q))]) }
  if (o.kind === 'tm') {
    const M = p => a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * sin(4 * p) - 35 * e2 ** 3 / 3072 * sin(6 * p)), M0 = M(lat0 * R), q = (1 - sqrt(1 - e2)) / (1 + sqrt(1 - e2)), ep = e2 / (1 - e2)
    return flat((x, y) => {
      const u = (M0 + y / k) / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256)), p = u + (3 * q / 2 - 27 * q ** 3 / 32) * sin(2 * u) + (21 * q ** 2 / 16 - 55 * q ** 4 / 32) * sin(4 * u) + 151 * q ** 3 / 96 * sin(6 * u) + 1097 * q ** 4 / 512 * sin(8 * u)
      const C = ep * cos(p) ** 2, T = tan(p) ** 2, N = a / sqrt(1 - e2 * sin(p) ** 2), G = a * (1 - e2) / (1 - e2 * sin(p) ** 2) ** 1.5, D = x / (N * k)
      return [(D - (1 + 2 * T + C) * D ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * ep + 24 * T * T) * D ** 5 / 120) / cos(p), p - N * tan(p) / G * (D * D / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * ep) * D ** 4 / 24 + (61 + 90 * T + 298 * C + 45 * T * T - 252 * ep - 3 * C * C) * D ** 6 / 720)]
    })
  }
  if (o.kind === 'lcc') { const p1 = (lat1 ?? lat0) * R, p2 = (lat2 ?? lat1 ?? lat0) * R, n = abs(p1 - p2) < 1e-9 ? sin(p1) : log(m(p1) / m(p2)) / log(t(p1) / t(p2)), F = m(p1) / (n * t(p1) ** n), r0 = a * k * F * t(lat0 * R) ** n, g = n < 0 ? -1 : 1; return flat((x, y) => { const r = g * sqrt(x * x + (r0 - y) ** 2); return [atan2(g * x, g * (r0 - y)) / n, back((r / (a * k * F)) ** (1 / n))] }) }
  if (o.kind === 'albers') {
    const Q = p => e ? (1 - e2) * (sin(p) / (1 - e2 * sin(p) ** 2) - log(S(sin(p))) / (2 * e)) : 2 * sin(p), p1 = lat1 * R, p2 = (lat2 ?? lat1) * R, n = abs(p1 - p2) < 1e-9 ? sin(p1) : (m(p1) ** 2 - m(p2) ** 2) / (Q(p2) - Q(p1)), C = m(p1) ** 2 + n * Q(p1), r0 = a * sqrt(C - n * Q(lat0 * R)) / n
    return flat((x, y) => { const r2 = x * x + (r0 - y) ** 2, q = (C - r2 * n * n / (a * a)) / n; let p = asin(Math.max(-1, Math.min(1, q / 2))); if (e) for (let i = 0; i < 12; i++) { const s = sin(p), w = 1 - e2 * s * s; p += w * w / (2 * cos(p)) * (q / (1 - e2) - s / w + log(S(s)) / (2 * e)) } return [atan2(n < 0 ? -x : x, n < 0 ? y - r0 : r0 - y) / n, p] })
  }
  if (o.kind === 'omerc') {   // Michigan's and southeast Alaska's
    const p0 = lat0 * R, az = o.az * R, gc = (o.skew ?? o.az) * R, B = sqrt(1 + e2 * cos(p0) ** 4 / (1 - e2)), A = a * B * k * sqrt(1 - e2) / (1 - e2 * sin(p0) ** 2), D = Math.max(1, B * sqrt(1 - e2) / (cos(p0) * sqrt(1 - e2 * sin(p0) ** 2))), F = D + Math.sign(p0 || 1) * sqrt(D * D - 1), E = F * t(p0) ** B, G = (F - 1 / F) / 2, g0 = asin(sin(az) / D), l0 = -asin(G * tan(g0)) / B, uc = o.mid ? A / B * atan2(sqrt(D * D - 1), cos(az)) * Math.sign(p0 || 1) : 0
    return flat((x, y) => { const v = x * cos(gc) - y * sin(gc), u = y * cos(gc) + x * sin(gc) + uc, q = exp(-B * v / A), s = (q - 1 / q) / 2, T = (q + 1 / q) / 2, V = sin(B * u / A), U = (V * cos(g0) + s * sin(g0)) / T; return [l0 - atan2(s * cos(g0) - V * sin(g0), cos(B * u / A)) / B, back((E / sqrt((1 + U) / (1 - U))) ** (1 / B))] })
  }
}
const GRS = { a: 6378137, f: 1 / 298.257222101 }, WGS = { a: 6378137, f: 1 / 298.257223563 }, WEB = { kind: 'web', a: 6378137, f: 0 }
export function prj(s) {   // the .prj file beside a shapefile. Nothing back means it's already longitude and latitude
  if (!s || !/^\W*PROJCS?\[/i.test(s)) { if (s && /^\W*(PROJCRS|PROJECTEDCRS)/i.test(s)) bad('Its .prj file is a newer kind that WarPig can\u2019t read. Save it in longitude and latitude (WGS 84) instead.'); return null }
  const P = {}; for (const [, k, v] of s.matchAll(/PARAMETER\s*\[\s*"([^"]+)"\s*,\s*([-+\d.eE]+)/gi)) P[k.toLowerCase().replace(/\W+/g, '_')] = +v; const how = (/PROJECTION\s*\[\s*"([^"]+)"/i.exec(s)?.[1] ?? '').toLowerCase().replace(/\W+/g, '_'), [, a, r] = /SPHEROID\s*\[\s*"[^"]*"\s*,\s*([\d.eE+]+)\s*,\s*([\d.eE+]+)/i.exec(s) ?? [0, 6378137, 298.257222101], rest = s.slice(s.search(/PROJECTION/i)), unit = +(/UNIT\s*\[\s*"[^"]*"\s*,\s*([\d.eE+-]+)/i.exec(rest)?.[1] ?? 1)
  const n = (...l) => { for (const k of l) if (P[k] !== undefined) return P[k] }, o = { a: +a, f: +r ? 1 / +r : 0, unit, fe: (n('false_easting') ?? 0) * unit, fn: (n('false_northing') ?? 0) * unit, k: n('scale_factor') ?? 1, lat0: n('latitude_of_origin', 'latitude_of_center', 'latitude_of_centre', 'central_parallel') ?? 0, lon0: n('central_meridian', 'longitude_of_center', 'longitude_of_centre', 'longitude_of_origin') ?? 0, lat1: n('standard_parallel_1'), lat2: n('standard_parallel_2') }
  if (/auxiliary|pseudo|web_mercator/.test(how) || /^\W*PROJCS?\[\s*"[^"]*(web.?mercator|pseudo.?mercator|900913)/i.test(s)) return grid({ ...WEB, unit, fe: o.fe, fn: o.fn })
  const kind = /oblique|skew/.test(how) ? 'omerc' : /transverse_mercator|gauss_kruger/.test(how) ? 'tm' : /lambert_conformal/.test(how) ? 'lcc' : /albers/.test(how) ? 'albers' : /mercator/.test(how) ? 'merc' : null
  if (!kind) bad(`Its shapes are on a grid WarPig can\u2019t read (${how.replace(/_/g, ' ') || 'unnamed'}). Save it in longitude and latitude (WGS 84) instead.`); return grid({ ...o, kind, az: n('azimuth'), skew: n('rectified_grid_angle', 'xy_plane_rotation'), mid: /center|centre/.test(how) })
}
function numbered(c) {   // a grid named by its EPSG number
  if (!c || [4326, 4269, 4267, 4759, 6318, 4617].includes(c)) return null; if ([3857, 3785, 900913, 102100, 102113].includes(c)) return grid(WEB); const tm = (z, e) => grid({ kind: 'tm', ...e, k: .9996, lon0: z * 6 - 183, fe: 5e5 }); if (c > 26900 && c < 26924) return tm(c - 26900, GRS); if (c > 32600 && c < 32661) return tm(c - 32600, WGS)
  if ([5070, 102003, 102039, 102008].includes(c)) return grid({ kind: 'albers', ...GRS, lat0: c === 102003 ? 37.5 : c === 102008 ? 40 : 23, lon0: -96, lat1: c === 102008 ? 20 : 29.5, lat2: c === 102008 ? 60 : 45.5 }); bad(`Its shapes are on a grid WarPig can\u2019t read (EPSG:${c}). Save it in longitude and latitude (WGS 84) instead.`)
}

// ---- KML, from Google Earth and Google My Maps ----
function kml(text) {
  const x = new DOMParser().parseFromString(text, 'text/xml'); if (x.getElementsByTagName('parsererror').length) bad('The KML file is damaged.')
  const all = (e, t) => [...e.getElementsByTagNameNS('*', t)], say = (e, t) => all(e, t)[0]?.textContent.trim() ?? '', near = (e, t) => [...e.children].find(c => c.localName === t), at = e => e ? e.textContent.trim().split(/\s+/).map(p => p.split(',').slice(0, 2).map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite)) : [], hue = s => /^[0-9a-f]{8}$/i.test(s) ? { c: '#' + s.slice(6) + s.slice(4, 6) + s.slice(2, 4), o: parseInt(s.slice(0, 2), 16) / 255 } : null
  const look = e => { const l = all(e, 'LineStyle')[0], p = all(e, 'PolyStyle')[0], a = l && hue(say(l, 'color')), b = p && hue(say(p, 'color')); return { ...(a ? { linecolor: a.c, lineopacity: a.o } : {}), ...(b ? { fillcolor: b.c, fillopacity: say(p, 'fill') === '0' ? 0 : b.o } : {}) } }, styles = new Map(all(x, 'Style').filter(e => e.id).map(e => ['#' + e.id, look(e)])); for (const e of all(x, 'StyleMap')) { const n = all(e, 'Pair').find(p => say(p, 'key') === 'normal'); if (n && e.id) styles.set('#' + e.id, styles.get(say(n, 'styleUrl')) ?? {}) }
  const out = []; for (const p of all(x, 'Placemark')) {
    const own = near(p, 'Style'), props = { name: near(p, 'name')?.textContent.trim() ?? '', ...(styles.get(near(p, 'styleUrl')?.textContent.trim()) ?? {}), ...(own ? look(own) : {}) }; for (const d of all(p, 'Data')) if (d.getAttribute('name')) props[d.getAttribute('name')] ??= say(d, 'value'); for (const d of all(p, 'SimpleData')) if (d.getAttribute('name')) props[d.getAttribute('name')] ??= d.textContent.trim()
    const add = geometry => out.push({ type: 'Feature', properties: props, geometry }), polys = all(p, 'Polygon').map(g => [...all(g, 'outerBoundaryIs'), ...all(g, 'innerBoundaryIs')].map(r => at(all(r, 'coordinates')[0])).filter(r => r.length > 3)).filter(g => g.length), lines = all(p, 'LineString').map(g => at(all(g, 'coordinates')[0])).filter(r => r.length > 1), pts = all(p, 'Point').flatMap(g => at(all(g, 'coordinates')[0]).slice(0, 1))
    if (polys.length) add({ type: 'MultiPolygon', coordinates: polys }); if (lines.length) add({ type: 'MultiLineString', coordinates: lines }); for (const c of pts) add({ type: 'Point', coordinates: c })
  } return { type: 'FeatureCollection', features: out }
}

// ---- one tidy form for all of them ----
const DEEP = { Point: 0, MultiPoint: 1, LineString: 1, MultiLineString: 2, Polygon: 2, MultiPolygon: 3 }
export function clean(j, from) {   // every shape with its own properties, no heights, about four inches of detail
  const out = [], pt = c => { const [x, y] = from ? from(c) : c; if (!Number.isFinite(x) || !Number.isFinite(y)) bad('Some of its points aren\u2019t numbers.'); if (abs(x) > 180.6 || abs(y) > 90.1) bad(from ? 'Its shapes land outside the world, so its .prj file may belong to another file.' : 'Its points aren\u2019t in longitude and latitude, and the file doesn\u2019t say what they are. If it\u2019s a shapefile, include its .prj file.'); return [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6] }
  const cut = (c, d) => d ? c.map(q => cut(q, d - 1)) : pt(c), props = p => { const o = {}; let n = 0; for (const [k, v] of Object.entries(p ?? {})) if (['string', 'number', 'boolean'].includes(typeof v) && n++ < 80) o[String(k).slice(0, 60)] = typeof v === 'string' ? v.slice(0, 160) : v; return o }
  const add = (g, p) => { if (!g) return; if (g.type === 'GeometryCollection') { for (const q of g.geometries ?? []) add(q, p); return } const d = DEEP[g.type]; if (d === undefined || !Array.isArray(g.coordinates) || !g.coordinates.length) return; const coordinates = cut(g.coordinates, d), geometry = { type: g.type, coordinates }; if (g.type === 'Polygon') geometry.coordinates = coordinates.filter(r => r.length > 3); if (g.type === 'MultiPolygon') geometry.coordinates = coordinates.map(q => q.filter(r => r.length > 3)).filter(q => q.length); if (geometry.coordinates.length) out.push({ type: 'Feature', properties: p, geometry }) }
  for (const f of j.type === 'FeatureCollection' ? j.features ?? [] : [j]) f?.type === 'Feature' ? add(f.geometry, props(f.properties)) : add(f, {}); return { type: 'FeatureCollection', features: out }
}
export function fromJson(j) {
  if (j?.type === 'Topology') return clean({ type: 'FeatureCollection', features: Object.values(j.objects ?? {}).flatMap(o => { const f = feature(j, o); return f.features ?? [f] }) })
  if (!/^(FeatureCollection|Feature|GeometryCollection|(Multi)?(Point|LineString|Polygon))$/.test(j?.type)) return null; const crs = j.crs?.properties?.name ?? '', n = /CRS84/i.test(crs) ? 0 : +(/(\d{4,6})\s*$/.exec(crs)?.[1] ?? 0); return clean(j, numbered(n))
}

// Takes what he picked or dropped, which can be several files at once, and gives back one entry for each layer in it: { name, geo }, or { name, text } for a table of precincts or blocks
export async function open(files) {
  const got = []; for (const f of files) got.push({ name: f.name, open: () => f.arrayBuffer() }); const out = [], sets = new Map(), first = b => new Uint8Array(b, 0, Math.min(4, b.byteLength))
  const one = async (f, inside) => {
    const k = kind(f.name); if (/^(shp|dbf|prj|cpg|shx|sbn|sbx|qix|qmd|qpj|fbn|fbx|ain|aih|atx|ixs|mxs)$/.test(k)) { const b = f.name.replace(/\.[^.]*$/, '').toLowerCase(); (sets.get(b) ?? sets.set(b, {}).get(b))[k] = f; return } if (/^(shp\.)?xml$/.test(k) && inside || /^(pdf|png|jpe?g|html?|docx?|xlsx?|lyr|lyrx|mxd|qgz|qgs|tif)$/.test(k)) return
    const b = await f.open(), [p, q] = first(b); if (p === 80 && q === 75) { if (inside) return; for (const z of unzip(b)) await one(z, true); return } if (first(b).join() === '0,0,39,10') { sets.set(f.name.toLowerCase(), { shp: { ...f, open: async () => b } }); return }
    const text = words(b).replace(/^\uFEFF/, ''); if (/^\s*[{[]/.test(text)) { let j; try { j = JSON.parse(text) } catch { bad(`${f.name} is damaged, or only part of it was saved.`) } const geo = fromJson(j); if (geo) out.push({ name: base(f.name), geo }); else if (!inside) out.push({ name: base(f.name), json: j }) } else if (/^\s*</.test(text)) { if (/<(\w+:)?kml/i.test(text)) out.push({ name: base(f.name), geo: clean(kml(text)) }) } else if (!inside || /^(csv|txt)$/.test(k)) out.push({ name: base(f.name), text })
  }
  for (const f of got) await one(f)
  for (const s of sets.values()) if (s.shp) {
    const g = shp(await s.shp.open()), rows = s.dbf ? dbf(await s.dbf.open(), s.cpg && words(await s.cpg.open())) : [], from = prj(s.prj && words(await s.prj.open())); out.push({ name: base(s.shp.name), geo: clean({ type: 'FeatureCollection', features: g.map((geometry, i) => ({ type: 'Feature', properties: rows[i] ?? {}, geometry })) }, from) })
  } else if (!out.length && files.length === 1 && s.dbf) bad('That\u2019s only part of a shapefile. Choose the .shp, .dbf and .prj files together, or the zip file they came in.')
  return out
}

// ---- where layers are kept: a line about each one, and its shapes apart, so the list opens at once ----
const sound = g => g?.type === 'FeatureCollection' && Array.isArray(g.features) && g.features.length > 0 && g.features.length < 3e5
export function about(geo) {   // what's in it, for the list and the switches
  let f = 0, l = 0, p = 0; const b = [1e9, 1e9, -1e9, -1e9], walk = c => { if (typeof c[0] === 'number') { if (c[0] < b[0]) b[0] = c[0]; if (c[1] < b[1]) b[1] = c[1]; if (c[0] > b[2]) b[2] = c[0]; if (c[1] > b[3]) b[3] = c[1] } else for (const q of c) walk(q) }, fields = new Set()
  for (const x of geo.features) { walk(x.geometry.coordinates); if (x.edge) continue; /Polygon/.test(x.geometry.type) ? f++ : /Line/.test(x.geometry.type) ? l++ : p++; if (fields.size < 80) for (const k in x.properties) fields.add(k) } return { f, l, p, box: b, fields: [...fields] }
}
export const shelf = {
  all: async st => (await bits.all('topm|')).filter(m => !st || m.st === st).sort((a, b) => b.at - a.at), meta: id => bits.get('topm|' + id), geo: id => bits.get('topg|' + id),
  async put({ geo, ...m }) { const o = { ...m, at: m.at ?? Date.now(), ...about(geo) }; await bits.put('topg|' + m.id, geo); await bits.put('topm|' + m.id, o); return o }, change: async (id, x) => { const m = await bits.get('topm|' + id); if (m) await bits.put('topm|' + id, { ...m, ...x }) },
  del: async id => { await bits.del('topm|' + id); await bits.del('topg|' + id) },
  // For a backup, or a map saved as a file: the layers those maps use, shapes and all. Without a list, every layer
  async pack(maps) { const want = maps && new Set(maps.flatMap(m => (m.tops ?? []).filter(t => t.k === 'f').map(t => t.i))), out = []; for (const { id, st, name, note, at, gone } of await shelf.all()) if (!want || want.has(id)) { const geo = await shelf.geo(id); if (geo) out.push({ id, st, name, at, ...(note ? { note } : {}), ...(gone ? { gone } : {}), geo }) } return out },
  async unpack(l) {   // from a file: only what makes sense, and never over one that's here already
    let n = 0; const here = new Set((await shelf.all()).map(m => m.id)); for (const x of Array.isArray(l) ? l.slice(0, 500) : []) { if (typeof x?.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id) || here.has(x.id) || !STATES[x.st] || !sound(x.geo)) continue; try { const geo = clean(x.geo); x.geo.features.forEach((f, i) => { if (f?.edge === 1 && geo.features.length === x.geo.features.length) geo.features[i].edge = 1 }); if (!geo.features.length) continue; await shelf.put({ id: x.id, st: x.st, name: String(x.name ?? 'Layer').slice(0, 60), at: Number.isFinite(x.at) ? x.at : Date.now(), ...(typeof x.note === 'string' ? { note: x.note.slice(0, 400) } : {}), ...(x.gone ? { gone: 1 } : {}), geo }); n++ } catch { /* not a layer */ } } return n
  },
}
