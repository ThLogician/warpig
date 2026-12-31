// The settings window: every choice by topic, and one button that puts them all back.
import { S, SHADE, FIRST_SET, VERSION, RELEASED, keep } from './model.js'
import { dialog, say, shut } from './ui.js'
import { LOOKS, open as earned, toward, wear } from './looks.js'
import { settled, backdrop, back0, help, credits } from './app.js'
import { icon } from './icons.js'
const TOPICS = [['results', 'Results', 'statistics'], ['map', 'Map and Terrain', 'map'], ['draw', 'Drawing', 'pencil'], ['look', 'Look', 'colors'], ['keys', 'Controls', 'move'], ['open', 'Opening Screen', 'open'], ['backup', 'Backups', 'saved'], ['offline', 'Offline', 'offline'], ['about', 'About', 'info']]
// key, name, what it does, and its choices: a list, 'sw' for on and off, or numbers for a slider
const ROWS = {
  results: ['The House and state legislatures', ['national', 'National View', 'Color each state by who won more seats, or show every district.', [['totals', 'Show Totals'], ['districts', 'Show Districts']]], ['seats', 'Seat Totals', 'With a state open, count its seats or the whole country\u2019s.', [['state', 'Selected State'], ['all', 'All Seats']]], ['specials', 'Special Elections', 'House seats filled between elections, listed beside the map and on each seat\u2019s card.', 'sw'],
    'President', ['ev', 'Viewing Type', 'Give each state\u2019s electoral votes to whoever won it, or count them as they were cast.', [['state', 'State Votes'], ['cast', 'Official EVs']]],
    'Senate, governor and state legislatures', ['heldMap', 'Map Held Seats', 'Darken the states with no race by who already held them.', 'sw'], ['heldLeg', 'Map Held Districts', 'The same for a state legislature\u2019s districts.', 'sw'], ['heldPie', 'Pie Held Seats', 'Count the seats that weren\u2019t up.', 'sw'], ['cycle', 'Off Cycle Elections', 'Races in odd years, such as Virginia\u2019s for governor.', 'sw'],
    'Every office', ['flips', 'Flip States', 'Stripes on seats that changed parties.', 'sw'], ['pie', 'Pie Style', 'What the ring counts.', [['margins', 'Margins'], ['votes', 'Popular Vote'], ['both', 'All Data']]], ['ballot', 'Party Affiliations', 'Show independents with the party they sat with, or as the ballot had them.', [[0, 'Caucus'], [1, 'Ballot']]],
    ['two', 'Vote Shares', 'Standard counts every candidate in results and only the two parties in drawings. The others use one rule for both. Ratings always compare the two parties.', [['each', 'Standard'], ['two', 'Two-Party'], ['all', 'All Votes']]], ['date', 'Date Format', '', [[0, 'MM/DD/YYYY'], [1, 'DD/MM/YYYY'], [2, 'YYYY/MM/DD']]]],
  map: [['back', 'Background Map', 'Behind the districts.', [['plain', 'Plain'], ['streets', 'Streets'], ['topo', 'Topographic'], ['sat', 'Satellite']]], ['relief', 'Mountains', 'Shading that shows the shape of the land. Topographic and 3D always have it.', 'sw'], ['houses', '3D Buildings', 'They rise when the map is tilted.', 'sw'], ['height', 'Height in 3D', 'How far the mountains stand up.', [1, 5, .5, 'x']], ['contours', 'Contour Lines', '', [[0, 'Topographic Only'], [1, 'Always']]], ['ridges', 'Ridgelines', '', 'sw'], ['water', 'Rivers and Water', '', 'sw'], ['towns', 'Town and County Names', '', 'sw'], ['strength', 'Color Strength', 'How strongly districts are colored over the land.', [40, 100, 2, '%']], ['tribal', 'Tribal Lands', 'Reservations and other tribal areas, from the 2020 census.', 'sw'], ['neighbors', 'Neighboring Land', 'Show a little of the states around.', 'sw'], ['quality', 'Map Quality', 'Auto lowers the detail when the computer falls behind.', [['auto', 'Auto'], ['light', 'Light'], ['full', 'Full']]], 'Population numbers, inside a state', ['popC', 'Counties', '', 'sw'], ['popT', 'Cities and Towns', '', 'sw'], ['popP', 'Precincts', '', 'sw'], ['popB', 'Census Blocks', '', 'sw']],
  look: [['theme', 'Theme', 'Light suits a bright room or a projector.', [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Match This Computer']]], ['text', 'Text Size', 'Menus, tables and names on the map.', [['normal', 'Normal'], ['large', 'Large'], ['largest', 'Largest']]]],
  keys: [['move', 'Move the Map With', 'Two fingers move while one paints, or use the hand button like Dave\u2019s.', [['two', 'Two Fingers'], ['buttons', 'Buttons Only']]], ['swipe', 'Trackpad Swipe', 'What two fingers on the trackpad do.', [['move', 'Moves the Map'], ['zoom', 'Zooms']]], ['keys', 'Single-Key Shortcuts', 'Turn these off if a stray key ever changes the map. Ctrl + Z, Esc and the arrow keys still work.', 'sw']],
  open: [['open', 'Start On', 'What shows first when WarPig opens.', [['us', 'National Map'], ['va', 'Virginia'], ['last', 'Last Drawing'], ['new', 'New Drawing']]]],
}
let at = '', D
const now = k => k === 'back' ? back0() : S.set[k]
function row(r) {
  if (typeof r === 'string') return `<h3>${r}</h3>`; const [k, t, s, o] = r, head = `<div><b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>`
  if (o === 'sw') return `<label class="opt1">${head}<input class="sw" type="checkbox" role="switch" data-k="${k}" ${now(k) ? 'checked' : ''}></label>`
  if (!Array.isArray(o[0])) return `<label class="opt1">${head}<span class="nums"><input type="range" data-k="${k}" min="${o[0]}" max="${o[1]}" step="${o[2]}" value="${now(k)}"><output>${now(k)}${o[3]}</output></span></label>`
  return `<div class="opt1 ${o.map(x => x[1]).join('').length > 30 ? 'tall' : ''}">${head}<div class="seg" role="radiogroup" aria-label="${t}">${o.map(([v, n]) => `<button role="radio" aria-checked="${now(k) === v}" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div></div>`
}
const num1 = (k, t) => `<label><i style="width:14px;height:30px;border-radius:3px;background:linear-gradient(90deg,${SHADE.D[k]} 50%,${SHADE.R[k]} 0)"></i>${t}<input type="number" min="0" max="100" step="0.5" data-m="${{ 1: 'safe', 2: 'likely', 3: 'lean' }[k]}" value="${S.margins[{ 1: 'safe', 2: 'likely', 3: 'lean' }[k]]}"></label>`
const PAGE = {
  results: () => ROWS.results.map(row).join('') + `<div class="opt1 tall"><div><b>Margins</b><small>How many points ahead counts as each shade.</small></div><div class="nums" style="flex-wrap:wrap">${num1(1, 'Safe')}${num1(2, 'Likely')}${num1(3, 'Lean')}<button data-preset="15,5,1">Standard 15, 5, 1</button><button data-preset="5,3,1">Alternate 5, 3, 1</button></div></div>`,
  draw: () => `<div class="opt1"><div><b>What Details Shows</b><small>Hide the numbers you never use, and put the rest in order.</small></div><button data-go="parts">Choose\u2026</button></div><div class="opt1"><div><b>Second Details Panel</b><small>Watch a district and a precinct at the same time.</small></div><input class="sw" type="checkbox" role="switch" data-second ${S.set.panes.includes(',') ? 'checked' : ''} aria-label="Second details panel"></div>${ROWS.results.filter(r => r[0] === 'two').map(row).join('')}${ROWS.keys.filter(r => r[0] === 'move').map(row).join('')}`,
  look: () => ROWS.look.map(row).join('') + `<h3>Map colors</h3><p class="dim">You earn new ones in Challenges.</p><div class="gallery">${LOOKS.map(l => `<button data-look="${l.id}" aria-pressed="${l.id === S.set.look && earned(l)}" ${earned(l) ? '' : 'disabled'}>${l.sketch()}<b>${l.name}</b><small>${earned(l) ? l.id === S.set.look ? 'In use' : 'Tap to use' : toward(l)[2]}</small></button>`).join('')}</div>`,
  keys: () => ROWS.keys.map(row).join('') + '<div class="row"><button data-go="keys">See Every Shortcut</button></div>',
  backup: () => '<p class="dim">Looking\u2026</p>', offline: () => '<p class="dim">Looking\u2026</p>',
  about: () => `<p><b style="font:calc(20px*var(--t)) Head,serif">WarPig ${VERSION}</b><br><span class="dim">${RELEASED}</span></p><p>Elections on real terrain, and district drawing for every state. Everything runs on this computer: no account, no ads, no tracking.</p><div class="row"><button data-go="news">What\u2019s New</button><button data-go="report">Report a Problem</button><button data-go="credits">Credits and Sources</button></div>`,
}
export function settings(topic) {
  shut(); at = topic ?? (at || (S.draw ? 'draw' : S.st ? 'map' : 'results'))
  D = dialog(`<div class="prefs"><nav aria-label="Settings topics"><h2>Settings</h2>${TOPICS.map(([k, t, i]) => `<button data-t="${k}">${icon(i)}${t}</button>`).join('')}<span class="gap"></span><button data-back>${icon('undo')}Reset Settings</button></nav><div class="page" tabindex="-1"></div><button class="shut" data-x aria-label="Close">\u2715</button></div>`); D.classList.add('wide'); D.addEventListener('close', () => { D.classList.remove('wide'); D.onchange = D.oninput = null }, { once: true }); show(at)
  const nav = D.querySelector('nav'); nav.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) return show(b.dataset.t); if (b.dataset.sure) { reset(); return } b.dataset.sure = 1; b.lastChild.textContent = 'Yes, Reset'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.lastChild.textContent = 'Reset Settings' } }, 5000) }
}
function show(k) {
  at = k; for (const b of D.querySelectorAll('nav [data-t]')) b.setAttribute('aria-current', b.dataset.t === k); const p = D.querySelector('.page'), top = p.dataset.at === k ? p.scrollTop : 0; p.dataset.at = k
  p.innerHTML = `<h2>${TOPICS.find(t => t[0] === k)[1]}</h2>${PAGE[k]?.() ?? ROWS[k].map(row).join('')}`; p.scrollTop = top; p.onclick = click; D.onchange = change; D.oninput = slide
  if (k === 'backup') import('./backup.js').then(b => b.page(p, () => show('backup'))); if (k === 'offline') import('./offline.js').then(o => o.page(p))
}
const put = (k, v) => { if (k === 'back') backdrop(v); else { S.set[k] = v; keep() } settled() }
function click(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset
  if (d.v !== undefined) { const r = Object.values(ROWS).flat().find(r => r[0] === d.k), v = r[3].find(o => String(o[0]) === d.v)[0]; put(d.k, v); for (const x of b.parentNode.children) x.setAttribute('aria-checked', x === b) }
  else if (d.preset) { const [safe, likely, lean] = d.preset.split(',').map(Number); S.margins = { safe, likely, lean }; keep(); settled(); show(at) } else if (d.look !== undefined) { wear(d.look); settled(); show(at) }
  else if (d.go === 'parts') import('./details.js').then(x => { D.close(); x.pick(() => settings('draw')) }); else if (d.go === 'keys') { D.close(); help() } else if (d.go === 'news' || d.go === 'report') { D.close(); import('./help.js').then(h => h[d.go]()) } else if (d.go === 'credits') { D.close(); credits() }
}
function change(e) {
  const t = e.target, d = t.dataset; if (d.m) { S.margins[d.m] = Math.max(0, +t.value || 0); keep(); settled() } else if ('second' in d) { const [a] = S.set.panes.split(','); S.set.panes = t.checked ? `${a},${a === 'unit' ? 'county' : 'unit'}` : a; keep(); settled() } else if (d.k && t.type === 'checkbox') put(d.k, +t.checked)
}
function slide(e) { const t = e.target; if (t.type !== 'range' || !t.dataset.k) return; const u = Object.values(ROWS).flat().find(r => r[0] === t.dataset.k)[3][3]; t.nextElementSibling.textContent = t.value + u; put(t.dataset.k, +t.value) }
function reset() { Object.assign(S.set, FIRST_SET, { soft: {} }); S.margins = { safe: 15, likely: 5, lean: 1 }; keep(); settled(); show(at); say('Settings are back to how they came. Your maps haven\u2019t changed') }
