// His results maps: the list, names, links and files, JacksonJude's saved maps, and the color each party wears.
import { S, SHADE, GROUPS, charts, keep, dayOf } from './model.js'
import { now, tones, five, FIRST, dye, party, PARTY, OFFICE, PLACES, ORDER, last, nearest, yearsOf, start, show, store, forget, lost, tidyChart, put, plain, sharesOf, id } from './results.js'
import { $, esc, num, dialog, open, say, save, shut } from './ui.js'
import { paint, prefs, startEdit } from './app.js'
import { newParty } from './cards.js'
const when = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }), count = c => Object.keys(c.e).length + Object.keys(c.m ?? {}).length
export async function library() {
  let l; try { l = await charts.all() } catch { return dialog('<h2>My Results Maps</h2><p>This browser isn\u2019t letting WarPig save maps. A private window does that.</p><div class="row"><button data-x>OK</button></div>') }
  const d = dialog(`<h2>My Results Maps</h2>${l.length ? `<div class="scroll"><table class="maps"><tr><th>Name<th>Updated<th>Starts From<th>Changes<th></tr>${l.map(c => `<tr><td><button data-o="${c.id}">${esc(c.name)}</button><td>${when(c.updated)}<td>${OFFICE[c.k]} ${c.y}<td>${count(c)}<td><button class="del" data-del="${c.id}" aria-label="Delete ${esc(c.name)}">\u2715</button></tr>`).join('')}</table></div>` : '<p>Nothing here yet. Press Copy to start from the results on screen, then click a seat to change it.</p>'}<p class="dim">They save by themselves, on this computer, and go in your backups. Files saved from JacksonJude\u2019s site open here too.</p><div class="row"><button class="go1" id="nw">New Map</button><button id="op">Open a File\u2026</button><button data-x>Close</button></div>`)
  d.querySelector('#nw').onclick = () => { d.close(); fresh() }; d.querySelector('#op').onclick = () => { d.close(); $('file').click() }
  for (const b of d.querySelectorAll('[data-o]')) b.onclick = () => { d.close(); S.edit = null; show(l.find(c => c.id === b.dataset.o)); paint() }
  for (const b of d.querySelectorAll('[data-del]')) b.onclick = async () => { if (b.textContent !== 'Delete?') { b.textContent = 'Delete?'; return } await remove(b.dataset.del); library() }
}
export async function remove(i) { if (S.chart?.id === i) forget(); await charts.del(i); if (S.chart?.id === i) { S.edit = null; show(null); S.want = S.year; await paint() } if (S.cmp === '#' + i) { S.cmp = null; S.cmpc = null; await paint() } }
export function rename() {
  const c = S.chart, d = dialog(`<form method="dialog"><h2>Rename this map</h2><label>Name<input id="cn" maxlength="60" value="${esc(c.name)}" autocomplete="off"></label><div class="row"><button class="go1" value="ok">Save</button><button value="no">Cancel</button></div></form>`); d.querySelector('#cn').select()
  d.addEventListener('close', () => { const n = d.querySelector('#cn')?.value.trim(); if (d.returnValue === 'ok' && n) { c.name = n; store(); paint() } d.returnValue = '' }, { once: true })
}
export function fresh() {   // a new map from any election
  const { k, y } = now(), opt = k => yearsOf(k).slice().reverse().map(x => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')
  const d = dialog(`<form method="dialog"><h2>New results map</h2><label>Office<select id="nk">${ORDER.map(x => `<option value="${x}" ${x === k ? 'selected' : ''}>${OFFICE[x]}</option>`).join('')}</select></label><label>Start from<select id="ny">${opt(k)}</select></label><label>Name<input id="nn" maxlength="60" placeholder="Leave it blank to name it later" autocomplete="off"></label><div class="row"><button class="go1" value="ok">Start Editing</button><button value="no">Cancel</button></div></form>`)
  d.querySelector('#nk').onchange = e => { d.querySelector('#ny').innerHTML = opt(e.target.value) }
  d.addEventListener('close', async () => { if (d.returnValue !== 'ok') return; d.returnValue = ''; const a = d.querySelector('#nk').value, b = +d.querySelector('#ny').value; await start({ k: a, y: b }, d.querySelector('#nn').value.trim() || undefined); startEdit('margin') }, { once: true })
}

// ---- links: the whole map is inside ----
const pipe = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer()), b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
// Someone else doesn't have his drawings, so in a link or a file their districts become plain leads
const flat = c => { if (!c.m) return c.e; const o = {}; for (const s of Object.keys(PLACES)) { const l = plain({ k: c.k, y: c.y, chart: { ...c, e: {} } }, s); if (l[0]?.mine) for (const r of l) o[id(s, r.d)] = r.w ? Math.round(r.m * 100) / 100 * (r.w === 'D' ? 1 : -1) : 0; else if (c.o) for (const r of plain({ k: c.k, y: c.y }, s)) o[id(s, r.d)] = 'off' } return { ...o, ...c.e } }
export async function link(c = S.chart) { const { k, y, p, n, name } = c, e = flat(c); return `${location.origin}${location.pathname}#e=${b64(await pipe(new TextEncoder().encode(JSON.stringify({ k, y, e, p, n, name })), new CompressionStream('deflate-raw')))}` }
export async function fromLink(s) { return tidyChart(JSON.parse(new TextDecoder().decode(await pipe(un64(s), new DecompressionStream('deflate-raw'))))) }
export async function keepOne(c) { const all = await charts.all().catch(() => []), n = c.name; for (let i = 2; all.some(x => x.name === c.name && x.id !== c.id); i++) c.name = `${n} ${i}`.slice(0, 60); await charts.put(c).catch(lost); S.edit = null; show(c); return c }

// ---- JacksonJude's saved maps: his JSON, or the CSV inside it ----
const CODE = { DEM: 'D', REP: 'R', WIG: 'W', NRP: 'NR', DRP: 'DR', FED: 'F', LIB: 'L', GRN: 'G', REF: 'RF', FS: 'FS', IND: 'I', INDGEN: 'I' }, SEAT = Object.fromEntries(Object.entries(PLACES).map(([k, n]) => [n.toLowerCase(), k]))
function rows(t) {   // plain CSV, quotes and all
  const o = []; let r = [''], q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { r[r.length - 1] += '"'; i++ } else q = false } else r[r.length - 1] += c } else if (c === '"') q = true; else if (c === ',') r.push(''); else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; o.push(r); r = [''] } else r[r.length - 1] += c } if (r.length > 1 || r[0]) o.push(r); return o
}
export function fromJude(text, j, file = '') {   // null if it isn't one of his
  const csv = typeof j?.mapData === 'string' ? j.mapData : j ? null : text; if (!csv || !/^\uFEFF?date,/.test(csv)) return null; const [head, ...body] = rows(csv.replace(/^\uFEFF/, '')), at = n => head.indexOf(n), col = { reg: at('region') >= 0 ? at('region') : at('state'), d: at('district'), n: at('candidate'), p: at('party'), v: at('percent') >= 0 ? at('percent') : at('voteshare'), off: at('disabled'), sp: at('special') }
  if (at('county') >= 0) throw Error('This is a county map from JacksonJude\u2019s site. WarPig opens his House, Senate, governor and President maps.'); if (col.reg < 0 || col.p < 0 || col.v < 0) return null
  const k = col.d >= 0 ? 'H' : at('class') >= 0 ? 'S' : at('offyear') >= 0 || at('runoff') >= 0 ? 'G' : 'P', list = body.filter(r => r.length === head.length); if (!list.length) throw Error('That map is empty.')
  const year = Math.max(...list.map(r => +(/(\d{4})\s*$/.exec(r[0]) ?? [])[1] || 0)), y = nearest(k, year), most = Math.max(...list.map(r => Math.abs(+r[col.v]) || 0)), by = most <= 1.0001 ? 100 : 1, share = j ? +j.editingMode === 1 : null, p = {}, own = new Map()
  for (const c of Array.isArray(j?.customParties) ? j.customParties : []) if (typeof c?.id === 'string' && own.size < 12) { const i = `X${own.size + 1}`, m = c.marginColors ?? {}, hex = [m.safe, m.likely, m.lean].find(h => /^#[0-9a-f]{6}$/i.test(h)) ?? '#2e9e62'; own.set(c.id, i); p[i] = { n: String(c.shortName ?? c.names?.[0] ?? c.candidateName ?? 'New Party').slice(0, 40), c: hex.toLowerCase() } }
  const code = x => CODE[x] ?? own.get(x) ?? (x.startsWith('IND') ? 'I' : x === 'Tossup' ? null : 'O'), place = s => { const t = s.trim().replace(/[ -]+(Special|S)$/i, ''); const m = /^([A-Za-z]{2})(?:-(?:D|AL)?(\d*))?$/.exec(t); if (m && PLACES[m[1].toUpperCase()]) return [m[1].toUpperCase(), +m[2] || 0]; const n = t.toLowerCase(), e = Object.keys(SEAT).filter(q => n.startsWith(q)).sort((a, b) => b.length - a.length)[0]; return e ? [SEAT[e], +(/(\d)/.exec(n.slice(e.length)) ?? [])[1] || 0] : null }
  const races = new Map(); for (const r of list) { const w = place(r[col.reg]); if (!w) continue; const sp = k === 'S' && (/TRUE/i.test(r[col.sp]) || /[ -](S|Special)$/i.test(r[col.reg])), d = k === 'H' ? +r[col.d] || 0 : k === 'P' ? w[1] : sp ? 1 : 0, i = id(w[0], d, k), g = races.get(i) ?? { c: [], off: false }; if (/TRUE/i.test(r[col.off] ?? '')) g.off = true; g.c.push([r[col.n], r[col.p], (+r[col.v] || 0) * by]); races.set(i, g) }
  const e = {}, names = {}; let shares = 0; for (const [i, g] of races) {
    const c = g.c.filter(q => code(q[1])), sum = c.reduce((a, q) => a + q[2], 0); if (g.off) { e[i] = 'off'; continue } const whole = share ?? (c.filter(q => q[2] > 0).length > 1 && sum > 60)
    if (whole && sum > 0) { shares++; e[i] = { c: c.filter(q => q[2] > 0 || c.length < 3).slice(0, 24).map(([n, q, v]) => [String(n).slice(0, 60), code(q), Math.round(Math.min(100, v / (sum > 100.5 ? sum / 100 : 1)) * 1e3) / 1e3]) } }
    else { const [n, q, v] = c.sort((a, b) => b[2] - a[2])[0] ?? []; if (q === undefined || !v) { e[i] = 0; continue } const w = code(q), m = Math.min(100, Math.round(v * 1e3) / 1e3); e[i] = w === 'D' ? m : w === 'R' ? -m : { w, m }; if (k === 'P' && n && !/^(Democratic|Republican|Independent)$/.test(n)) names[w] = String(n).slice(0, 40) }
  }
  const c = tidyChart({ name: file.replace(/\.[^.]*$/, '').slice(0, 60) || `JacksonJude ${OFFICE[k]} map`, k, y, e, p, n: names }); if (!c || !Object.keys(c.e).length) throw Error('WarPig couldn\u2019t match any of its places.'); const mv = j?.marginValues; if (mv && [mv.safe, mv.likely, mv.lean].every(v => Number.isFinite(+v) && +v >= 0)) c.margins = { safe: +mv.safe, likely: +mv.likely, lean: +mv.lean }
  c.note = `${Object.keys(c.e).length} ${k === 'H' ? 'seats' : 'races'}, ${shares ? 'with each candidate\u2019s share' : 'by margin'}. It starts from the real ${y} results.`; return c
}
const BACK = Object.fromEntries(Object.entries(CODE).filter(([a]) => a !== 'INDGEN').map(([a, b]) => [b, a])), cell = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v)
export function toJude(c = S.chart) {   // the same map as one of his files, for opening on his site
  if (c.m) c = { ...c, e: flat(c), m: undefined, o: undefined }
  const ref = { k: c.k, y: c.y, chart: c }, all = Object.keys(PLACES).flatMap(s => plain(ref, s)), wide = Object.values(c.e).some(v => v?.c), date = dayOf(c.y), day = `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`, code = p => BACK[p] ?? 'INDGEN', out = [], by = c.k === 'H' || c.k === 'P' ? 1 : .01
  const head = { H: 'date,region,district,candidate,party,voteshare,order,flip', P: 'date,region,disabled,candidate,party,percent,order,flip', S: 'date,region,class,special,runoff,offyear,disabled,candidate,party,voteshare,order,flip', G: 'date,region,special,runoff,offyear,disabled,candidate,party,voteshare,order,flip' }[c.k]
  for (const r of all) {
    const s = sharesOf(r), l = wide ? (r.c.length && !r.bare ? r.c.map(q => [q[1], q[2], q[3] / (r.pair || r.total || 1) * 100]) : Object.entries(s).map(([p, v]) => [party(p), p, v])) : [[r.w ? party(r.w) : 'Independent', r.w ?? 'I', r.w ? r.m ?? 100 : 0]], off = r.off ? 'TRUE' : 'FALSE', f = 'FALSE'
    l.slice(0, 8).forEach(([n, p, v], i) => { const x = +(v * by).toFixed(6), t = [cell(n), code(p), x, wide ? i : '', f].join(); out.push(c.k === 'H' ? `${day},${r.st},${r.d},${t}` : c.k === 'P' ? `${day},${r.d ? `${r.st}-D${r.d}` : PLACES[r.st]},${off},${t}` : `${day},${PLACES[r.st]},${c.k === 'S' ? ',' : ''}${r.sp ? 'TRUE' : 'FALSE'},FALSE,FALSE,${off},${t}`) })
  }
  return JSON.stringify({ mapData: `${head}\n${out.join('\n')}`, marginValues: { ...S.margins, tilt: Number.MIN_VALUE }, partyIDs: [...new Set(all.map(r => code(r.w ?? 'I')))], customParties: [], editingMode: wide ? 1 : 0 })
}

// ---- what a party's button opens: its five shades, ready-made sets, and on a map of his own, its candidate ----
const SETS = [['Standard', null], ['Bold', { D: '#0b3bd1', R: '#d1101f' }], ['Soft', { D: '#4a6fa5', R: '#b5544f' }], ['Swapped', { D: '#be1c29', R: '#1c408c' }]]
const wear = (p, l) => { if (!l || FIRST[p] && l.every((c, i) => c.toLowerCase() === FIRST[p][i].toLowerCase())) delete S.tones[p]; else S.tones[p] = l; dye(); keep(); dispatchEvent(new Event('settled')) }
export function colors(p, again) {   // rows for the menu
  const t = tones(p), own = S.src === 'mine' && S.chart
  return [{ html: `<b>${esc(party(p))}</b>`, tag: 'p' }, { html: `<span class="five">${t.map((c, i) => `<label title="${GROUPS[i] === 'Current' ? 'Held or unopposed' : GROUPS[i]}"><input type="color" value="${c}" data-i="${i}" aria-label="${party(p)}, ${GROUPS[i]}"><small>${GROUPS[i] === 'Current' ? 'Held' : GROUPS[i]}</small></label>`).join('')}</span>`, tag: 'div', bind: e => { e.className = 'mrow'; e.onchange = v => { const i = v.target.dataset.i; if (i === undefined) return; const l = [...tones(p)]; if (+i === 1 && !S.tones[p]) wear(p, five(v.target.value)); else { l[+i] = v.target.value; wear(p, l) } again() } } },
    ...(p === 'D' || p === 'R' ? SETS.map(([n, s], i) => ({ t: n, cut: !i, stay: true, on: !s ? !S.tones.D && !S.tones.R : S.tones.D?.[1] === s.D && S.tones.R?.[1] === s.R, go: () => { for (const q of ['D', 'R']) wear(q, s ? five(s[q]) : null); again() } })) : S.tones[p] ? [{ t: 'Standard Colors', cut: true, go: () => wear(p, null) }] : []),
    ...(own ? [{ t: S.chart.n?.[p] ? `Rename ${S.chart.n[p]}\u2026` : 'Name Its Candidate\u2026', cut: true, go: () => name(p) }, ...(S.edit ? [{ t: S.pick === p ? 'Click for Tossups Instead' : 'Give Clicks to This Party', go: () => { S.pick = S.pick === p ? null : p; paint() } }] : [])] : [])]
}
function name(p) {
  const c = S.chart, d = dialog(`<form method="dialog"><h2>${esc(party(p))}</h2><label>Who is running<input id="pn" maxlength="40" value="${esc(c.n?.[p] ?? '')}" placeholder="${esc(party(p))}" autocomplete="off"></label><div class="row"><button class="go1" value="ok">Save</button><button value="no">Cancel</button></div></form>`)
  d.addEventListener('close', () => { if (d.returnValue === 'ok') { const v = d.querySelector('#pn').value.trim(); c.n ??= {}; v ? c.n[p] = v : delete c.n[p]; store(); paint() } d.returnValue = '' }, { once: true })
}
export const addParty = () => newParty(p => { if (p) { S.pick = p; store(); paint() } })
