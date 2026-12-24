// The Rules Checker: every state's law on drawing districts, and how today's map, or his own, measures up to it.
import { S, STATES, EVERY, MORE, load } from './model.js'
import { $, esc, note } from './ui.js'
import { go, startDraw, drawPart } from './app.js'
import { land, Plan, unrle, recut, plain, recent } from './plan.js'
import { CREDIT } from './hub.js'
import { KIND, NCSL, SCHOOL, rules, check, STATES_WITH } from './rules.js'
const LEVELS = [['congress', 'Congress'], ['upper', 'State Senate'], ['lower', 'State House']], MARK = { yes: ['\u2713', 'Met'], no: ['\u2717', 'Not met'], ok: ['\u2022', 'Measured'], look: ['!', 'Worth a look'], ask: ['?', 'Needs a person'] }
const WORDS = { LA: ['parish', 'parishes'], AK: ['borough', 'boroughs'], VA: ['county or city', 'counties and cities'], PR: ['municipio', 'municipios'] }, words = (st, title) => { const [county, counties] = WORDS[st] ?? ['county', 'counties']; return { state: STATES[st], county, counties, title } }
const levelName = (st, l) => ({ NE: { upper: 'Legislature', lower: 'Legislature' }, DC: { upper: 'Wards' }, PR: { upper: 'Senate', lower: 'House' } })[st]?.[l] ?? LEVELS.find(x => x[0] === l)[1], levels = st => LEVELS.filter(([l]) => !(l === 'lower' && (st === 'NE' || st === 'DC') || l === 'congress' && MORE[st])), away = (t, u) => u ? `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t), lower = t => t[0].toLowerCase() + t.slice(1)
const row = x => `<li class="${x.s}"><i title="${MARK[x.s][1]}" aria-label="${MARK[x.s][1]}">${MARK[x.s][0]}</i><div><b>${x.t}</b><span>${x.v}</span>${x.law ? `<small>${x.law}</small>` : ''}</div></li>`
const tally = r => { const n = s => r.rows.filter(x => x.s === s).length; return [[n('yes'), 'met'], [n('no'), 'not met'], [n('ok') + n('look'), 'measured'], [n('ask'), n('ask') === 1 ? 'needs a person' : 'need a person']].filter(x => x[0]).map(x => x.join(' ')).join(', ') }
const extra = (st, r) => { const soft = r.list.filter(x => !x[1]).map(([k]) => lower(KIND[k][0])); return [r.none ? `${STATES[st]} sets no rules of its own for ${r.level === 'congress' ? 'Congress' : 'its legislature'}. Federal law still applies.` : '', r.rank ? `${STATES[st]} ranks these: ${r.rank}.` : '', r.say ?? '', soft.length ? `Allowed, but not required: ${soft.join(', ')}.` : ''].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('') }
const sources = (st, r) => `<p class="dim src">Sources: ${[...(r.law ?? []).map(([t, u]) => away(t, u)), ...(MORE[st] ? [] : [away('Loyola Law School', SCHOOL(STATES[st])), away('National Conference of State Legislatures', NCSL)])].join(', ')}. Checked December 2026. This isn\u2019t legal advice.</p>`
const about = (st, level) => ({ ...rules(st, level), level })

// ---- beside a drawing, checked again after every change ----
let dock, soon
export async function open() {
  if (!S.draw) return book(S.st ?? 'VA')
  const dr = await drawPart(), st = S.st, level = S.draw.level === 'other' ? 'congress' : S.draw.level, r = about(st, level); if (dock) dr.onChange.delete(dock)
  const show = () => {
    if (!S.draw) return; const c = check(dr.P, dr.real?.plan, st, level, words(st, dr.title)), at = $('note').scrollTop
    const n = note(`<div class="gh"><h2>${STATES[st]}\u2019s rules</h2><button data-x aria-label="Close">\u2715</button></div><p class="dim">${levelName(st, level)}: ${tally(c)}</p><ul class="law">${c.rows.map(row).join('')}</ul>${extra(st, r)}${sources(st, r)}${recent(dr.P.vote) ? `<p class="dim">${CREDIT.study}</p>` : ''}<div class="row"><button data-all>All 50 States</button></div>`, n => { n.onclick = e => { if (e.target.closest('[data-x]')) { dr.onChange.delete(dock); dock = null; note(null) } else if (e.target.closest('[data-all]')) book(st, 'all') } }, 'r'); n.scrollTop = at
  }
  dock = () => { if ($('note').hidden || !$('note').querySelector('.law')) { dr.onChange.delete(dock); dock = null; return } clearTimeout(soon); soon = setTimeout(show, 120) }; dr.onChange.add(dock); dr.onStop.push(() => { dr.onChange.delete(dock); dock = null }); show()
}

// ---- the whole book ----
const B = $('book'); let at = 'VA', level = 'congress', page = 'state', turn = 0, sort = ''
const kept = new Map()
async function today(st, lv, tell) {   // today's real map, exact to the block, already counted
  const key = st + lv; if (kept.has(key)) return kept.get(key); const [L, o] = await Promise.all([land(st), load(`data/official/${st}.json`)]), k = lv === 'congress' ? ['c2026', 'c2021', 'c2024'].find(x => o[x]) : lv; if (!o[k]) return null
  const a = unrle(o[k].a), p = new Plan(L, Math.max(...a), a, o[k].seats, plain(st, lv)); await recut(p, o[k].b, tell); p.count(); p.names = L.u.maps[k + 'Names']; kept.set(key, p); if (kept.size > 4) kept.delete(kept.keys().next().value); return p
}
export function book(st = at, to = 'state') { at = st; page = to; if (rules(at, level).one) level = 'upper'; B.hidden = false; draw(); B.querySelector(page === 'state' ? '[aria-pressed=true][data-st]' : 'h2')?.scrollIntoView({ block: 'nearest' }) }
export const shut = () => { B.hidden = true; B.innerHTML = ''; turn++ }
function draw() {
  const top = B.querySelector('.pick')?.scrollTop ?? 0; B.innerHTML = `<div class="ph"><h2>Rules Checker</h2><div class="set" role="group" aria-label="View"><button data-page="state" aria-pressed="${page === 'state'}">One State</button><button data-page="all" aria-pressed="${page === 'all'}">All 50 States</button></div><button data-x aria-label="Close">\u2715</button></div>${page === 'all' ? table() : `<div class="split"><div class="pick" role="group" aria-label="State">${['VA', ...EVERY.map(x => x[0]).filter(k => k !== 'VA')].map(k => `<button data-st="${k}" aria-pressed="${k === at}"><span>${STATES[k]}</span></button>`).join('')}</div><div class="have"></div></div>`}`
  if (page === 'state') { B.querySelector('.pick').scrollTop = top; one() }
}
async function one() {
  const me = ++turn, st = at, lv = level, r = about(st, lv), box = B.querySelector('.have'), few = levels(st), head = `<div class="lawtop"><h2>${STATES[st]}</h2><div class="set" role="group" aria-label="Kind of map">${few.map(([l]) => `<button data-lv="${l}" aria-pressed="${l === lv}">${levelName(st, l)}</button>`).join('')}</div></div>`
  if (r.one) { box.innerHTML = `${head}<p>${STATES[st]} has one House seat, so there are no congressional lines to draw.</p>`; return }
  const ask = `<p><button class="go1" data-draw>Draw ${STATES[st]} and Check as You Go</button></p>`, plainly = r.list.filter(x => x[1]).map(([k]) => row({ s: 'ask', t: KIND[k][0], v: KIND[k][1] })).join('')
  const page = (list, told) => { box.innerHTML = `${head}<div class="two"><div><h3>${told}</h3><ul class="law">${list}</ul></div><div><h3>Worth knowing</h3>${extra(st, r) || `<p>${STATES[st]}\u2019s list is short, and it applies the same way across the state.</p>`}${ask}${sources(st, r)}<p class="dim key">${Object.entries(MARK).map(([k, [m, t]]) => `<span class="law"><i class="${k}">${m}</i> ${t}</span>`).join('')}</p></div></div>` }
  page(plainly, 'What it asks for'); const h = box.querySelector('h3')
  try { const p = await today(st, lv, (n, of) => { if (me === turn && of > 8) h.textContent = `Measuring today\u2019s map, ${Math.round(n / of * 100)}%` }); if (me !== turn) return; if (!p) return; page(check(p, p, st, lv, words(st, k => p.names?.[k - 1] ?? k)).rows.map(row).join(''), 'How today\u2019s map measures up') } catch { if (me === turn) h.textContent = 'What it asks for. Measuring today\u2019s map needs the internet the first time.' }
}
const SHORT = { g: 'One piece', k: 'Compact', s: 'Counties and towns', i: 'Communities', o: 'Old cores', p: 'Incumbents apart', c: 'Competitive', f: 'Favors no one', d: 'No party data', r: 'Fair to parties', w: 'Whole precincts' }
const limit = (r, C) => r.one ? '\u2013' : !r.pop ? C ? 'Equal' : '10% range' : r.pop.range ? `${r.pop.range}% range` : `\u00B1${r.pop[0]}%`
function table() {   // who requires what, side by side
  const C = level === 'congress', lv = C ? 'congress' : 'upper', ks = Object.keys(SHORT), all = Object.keys(STATES).map(st => [st, rules(st, lv)]), has = (r, k) => r.list.find(x => x[0] === k), rank = r => { const x = has(r, sort); return !x ? 2 : x[1] ? 0 : 1 }
  if (sort) all.sort((a, b) => rank(a[1]) - rank(b[1]) || STATES[a[0]].localeCompare(STATES[b[0]]))
  return `<div class="have"><div class="lawtop"><p>What each state\u2019s constitution, laws, courts or adopted guidelines ask for. Choose a column to sort by it, or a state to open it.</p><div class="set" role="group" aria-label="Kind of map"><button data-lv="congress" aria-pressed="${C}">Congress</button><button data-lv="upper" aria-pressed="${!C}">Legislature</button></div></div><div class="scroll grid"><table><thead><tr><th>State<th>Population${ks.map(k => `<th><button data-sort="${k}" aria-pressed="${sort === k}" title="${esc(KIND[k][1])}">${SHORT[k]}<small>${STATES_WITH(k, lv).length}</small></button>`).join('')}</tr></thead><tbody>${all.map(([st, r]) => `<tr><td><button data-open="${st}">${STATES[st]}</button><td>${limit(r, C)}${r.one ? `<td colspan="${ks.length}" class="dim">One House seat, so no lines to draw` : r.none ? `<td colspan="${ks.length}" class="dim">No rules of its own` : ks.map(k => { const x = has(r, k); return `<td>${x ? `<b class="${x[1] ? 'must' : 'may'}" title="${x[1] ? 'Required' : 'Allowed'}">${x[1] ? '\u25CF' : '\u25CB'}</b>` : ''}` }).join('')}</tr>`).join('')}</tbody></table></div><p class="dim">\u25CF required, \u25CB allowed but not required. The number under each heading is how many states require it. Population is how far from equal districts can be. Where a state sets no limit, it shows the federal one: House districts as equal as practicable, and a 10% range for legislatures, from largest to smallest. Sources: ${away('National Conference of State Legislatures', NCSL)}, ${away('Loyola Law School', 'https://redistricting.lls.edu/redistricting-101/where-are-the-lines-drawn/')} and each state\u2019s own laws. Checked December 2026. This isn\u2019t legal advice.</p></div>`
}
B.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset
  if ('x' in d) shut(); else if (d.page) { page = d.page; draw() } else if (d.st) { at = d.st; if (rules(at, level).one || level === 'lower' && (at === 'NE' || at === 'DC')) level = 'upper'; draw() } else if (d.lv) { level = d.lv; draw() } else if (d.sort) { sort = sort === d.sort ? '' : d.sort; draw() } else if (d.open) { at = d.open; page = 'state'; if (rules(at, level).one) level = 'upper'; draw(); B.querySelector('.pick [aria-pressed=true]').scrollIntoView({ block: 'center' }) }
  else if ('draw' in d) { const st = at, lv = level; shut(); if (S.st !== st || S.draw) await go(st); await startDraw({ level: lv }); if (S.draw) open() }
})
