// The shortcuts card, what's new, and a note about a problem.
import { S, VERSION, RELEASED, FIRST_SET, keep } from './model.js'
import { $, esc, dialog, say, save } from './ui.js'
import { play1 } from './app.js'
const K = k => k.split(' ').map(x => x === '+' || x === 'to' ? x : `<kbd>${x}</kbd>`).join(' ')
const KEYS = [
  ['Exploring', [['Left Right', 'One election back or forward'], ['Down Up', 'Several elections at once'], ['Space', 'Play through the years, and stop'], ['T', 'Next office: House, President, Senate, governor, State Senate, State House'], ['V', 'Open Virginia, or close a state'], ['S', 'Map source'], ['M', 'Margins. Then 1 or 2 for a ready-made set'], ['C', 'Compare'], ['D', 'Draw districts'], ['Shift', 'Hold for votes in place of percents'], ['Esc', 'Close or go back']]],
  ['Drawing', [['1 to 9', 'Choose a district. Type 1 2 quickly for 12'], ['0', 'Erase'], ['F', 'Paint'], ['E', 'Eraser'], ['H', 'Hand, to move the map'], ['Space', 'Hold to move the map for a moment'], ['G', 'Paint level: county, city, precinct, block'], ['[ ]', 'Smaller or larger brush'], ['X', 'Next unfinished district'], ['O', 'Custom layers, on and off'], ['V', 'Next view: Statistics, Analyze and the rest'], ['Ctrl + Z', 'Undo'], ['Ctrl + Y', 'Redo'], ['Ctrl', 'Hold and drag to paint a box']]],
  ['The map', [['B', 'Streets, on and off'], ['L', 'Topographic, on and off'], ['3', 'Tilt the map and raise the buildings'], ['P', 'How each precinct votes'], ['N', 'Population numbers']]],
  ['Editing results', [['1 to 9', 'Choose a party, in the order of its buttons'], ['0', 'Clicks make a tossup'], ['Shift', 'Hold and click to type a margin'], ['Ctrl + Z', 'Undo'], ['Ctrl + Y', 'Redo'], ['Enter', 'Done editing']]],
]
export function keys() { dialog(`<h2>Shortcuts</h2>${S.set.keys ? '' : '<p class="warn">Single-key shortcuts are off. Settings, Controls turns them back on.</p>'}<div class="keys">${KEYS.map(([t, l]) => `<section><h3>${t}</h3>${l.map(([k, w]) => `<div><span>${K(k)}</span><span>${w}</span></div>`).join('')}</section>`).join('')}</div><p class="dim">On a Mac, use Command in place of Ctrl. Hold Shift with G or V to step back.</p><div class="row"><button data-x>Close</button></div>`) }
// Newest first. go: what "Show Me" opens
export const NEWS = [
  ['2.2.1', 'January 1, 2027', [
    ['Votes at once', 'Hold Shift over a card and its percents turn into votes right away. Before, nothing happened until you moved the pointer. It works on precincts now, and in Compare, where it shows how many votes each candidate gained or lost.'],
    ['Smoother pointing', 'The card keeps up with the pointer on the biggest State House maps. And the state you\u2019re pointing at gets ready in smaller steps, so it stays out of your way.'],
  ]],
  ['2.2.0', 'December 31, 2026', [
    ['State legislatures', 'State Senate and State House are in the office menu now: every regular election from 2000 to 2026. Point at a district for each candidate\u2019s votes and share, point at a state for its whole chamber, or open it to see its map.', 'L'],
    ['The lines of the time', 'Each election is drawn on the districts it was held on, including the House map a court drew for Virginia in 2019. For some states in 2000 and 2002, WarPig has no file of the lines, so it shows the whole state and the ring.'],
    ['Seats that weren\u2019t up', 'Many senates elect half their members at a time. The rest are in a darker shade, with the year each one won. Map Held Districts, in Settings, turns that off.'],
    ['All the usual tools', 'Compare two years, change the results on a map of your own, play through the timeline, or show every district in the country at once. The results work offline too, and so do Virginia\u2019s maps.'],
    ['Not counted yet', 'For November 2026, Hawaii, Kansas, Maine, Massachusetts, Nevada, North Dakota, Oregon, Tennessee, West Virginia, Montana\u2019s Senate and much of New York have winners but no vote counts in WarPig\u2019s sources. Each card says so.'],
    ['One fix', 'If you tapped Update right after opening WarPig, the new version could take a few minutes to show up. From the next update on, it switches right away.'],
  ]],
  ['2.1.0', 'December 28, 2026', [
    ['Split precincts keep your blocks', 'At the Precinct level, each district\u2019s part of a split precinct now paints like a precinct of its own, and so does the empty part. Paint a few blocks, go back to Precinct, and one tap fills in the rest without touching them. County and City still fill everything.'],
    ['Things open faster', 'States, drawings and windows get ready while you\u2019re looking at something else, so most of them are there when you tap. The national map is up before the rest of WarPig has loaded.'],
    ['A plainer campaign map', 'States and puzzle pieces are flat bronze, silver and gold now, to match the rest of WarPig. The medals are the same as ever.', 'campaign'],
    ['Three fixes', 'When you come back to a drawing, today\u2019s map is counted by the same votes as yours, even if you\u2019ve shifted them. The Offline window no longer says \u201Cpartly\u201D for a state that has just finished saving. And blocks you colored in one drawing don\u2019t show up in the next.'],
  ]],
  ['2.0.1', 'December 27, 2026', [
    ['Drawing is faster', 'After each stroke, WarPig works out only the districts it changed. You\u2019ll feel it most on a big map, like a State House, with the Rules Checker open.'],
    ['Find Non-contiguous picks the right piece', 'When a district comes apart, the piece where most of its people live counts as the district, and the tool takes you to the others. A small piece made of many blocks could pass for the district before.'],
  ]],
  ['2.0.0', 'December 26, 2026', [
    ['The campaign', 'Challenges open on a map of the country now, starting in Virginia. Every state is a puzzle with twelve pieces, one for each challenge. Any four pieces win its electoral votes and open the states next door, and 270 votes win the election. When all twelve pieces are bronze or better, the whole state turns bronze, and it keeps going from there.', 'campaign'],
    ['Ten new packs, with ribbons', 'Sixty challenges with a catch: the map upside down, whole counties only, the lights out, and seven more. Finish a pack and its ribbon is yours.', 'packs'],
    ['Sixteen map looks', 'Watercolor, stained glass, marble and gold, a subway map and more, painted right over the map. The four old ones have been done over, and the whole country wears them too.', 'looks'],
    ['New medals and achievements', 'Medals are struck in metal, each with its own picture, and there are more than a hundred achievements to find.', 'awards'],
    ['Blocks work in challenges', 'You can paint by census block in a challenge too, unless its own rules say otherwise. Each one shows what you can paint with before you start.'],
    ['What you\u2019ve earned stays yours', 'Everything you\u2019ve already played is still open. Your medals, records and looks came along too.'],
  ]],
  ['1.9.1', 'December 25, 2026', [
    ['Maps start flat', 'The mountains are off until you turn them on. With a state open, press the button with the peaks. They\u2019re in Settings too, under Map and Terrain. Topographic and 3D always show them.', 'map'],
    ['One setting for mountains', 'There were two called Relief. The background is called Plain now, and the switch is called Mountains.'],
  ]],
  ['1.9.0', 'December 25, 2026', [
    ['Custom Layers', 'Lay another map over the one you\u2019re drawing, see-through, and trace its lines. Open a District Shapes file from Dave\u2019s, a shapefile or KML, or choose one of your own maps or a real one. Lines, fill, labels and landmarks each have a switch.', 'tops'],
    ['November 2026 votes in every state', 'They\u2019re at the top of the list of votes for any drawing. Virginia and North Carolina have their real counts everywhere, and 26 more states have them for many precincts. The rest are estimates that add up to the real results, and they\u2019re marked.', 'votes'],
  ]],
  ['1.8.0', 'December 24, 2026', [
    ['How precincts voted in November 2026', 'Louisiana, Maryland, Mississippi, New Mexico, South Carolina and Vermont are in, for Senate, governor, House and more. Pick them wherever votes are listed. Where precinct lines have changed since 2020, the card says it\u2019s an estimate.'],
    ['Streets without the internet', 'If the street service is down, or you\u2019re offline, main roads, rivers and towns that come with WarPig stand in for it. The full streets come back by themselves.'],
    ['Compare from My Maps', 'Tick two to five maps of the same state, then press Compare.', 'mymaps'],
  ]],
  ['1.7.0', 'December 24, 2026', [
    ['My Maps', 'Pictures, notes, labels, search and sorting, the way Dave\u2019s lists them. Pick several at once to compare, back up or delete.', 'mymaps'],
    ['Color anything by anything', 'Districts, precincts, whole counties or cities, by lean, swing, turnout, every group at once, education, income, density, height or slope. It\u2019s all in Colors.'],
    ['DC and Puerto Rico', 'Both open from the list of states and can be drawn: DC\u2019s eight wards, and Puerto Rico\u2019s Senate and House districts.'],
    ['Dave\u2019s files from every state', 'Precinct files from Ohio, Maryland, North Carolina and 32 other states didn\u2019t open, or lost some precincts. Now they all open.'],
    ['Compare five maps', 'Ratings, splits and seats side by side. Shade the land that changed hands, swap maps, or save a table of who moved.'],
    ['Your maps, the whole country', 'Choose a House map for each state and see all 435 seats together.', 'atlas'],
    ['Labels on the map', 'Show each district\u2019s lean, swing or people beside its number. The choices are in Layers.'],
    ['Satellite, tribal lands and layer strengths', 'Every layer has its own slider.'],
    ['Templates', 'Save a look and start new maps with it. Look under Map Actions.'],
    ['More to export', 'Every score on one sheet, and people and votes for every precinct.'],
    ['Citizens of voting age', 'Statistics can count group shares by everyone, voting-age people or citizens.'],
    ['A spare for the mountains', 'If the service that sends the land outside Virginia is down, a second one steps in.'],
    ['A tour and a glossary', 'Both are under Explore. Tap a score\u2019s name to see what it means.', 'tour'],
  ]],
  ['1.6.0', 'December 24, 2026', [
    ['President, Senate and governors', 'Every race for President since 1788, and for the Senate and governor since 1914, next to the House. The new button at the top switches, and so does T.', 'P'],
    ['County by county', 'Open a state to see how each county voted, on the counties of that year. In 1860, Virginia still reaches the Ohio River.'],
    ['Every House since 1789', 'All 120 Congresses, with the districts of their day. The play button runs through them.', 'years'],
    ['Seats over time', 'A chart of every year, for the country or any state. Tap a year to go there.', 'every'],
    ['Special elections', 'The House seats filled between elections are listed under the chart, and on each seat\u2019s card.'],
    ['Compare any two maps', 'Two sliders pick the years. Two different offices work too, so you can see who ran ahead of the ticket.'],
    ['Results maps with names', 'Copy any election, then give states away, type every candidate\u2019s share, or add a party. Each map keeps its own undo.', 'charts'],
    ['JacksonJude\u2019s files open here', 'Use Open a File for maps saved on his site. Yours can be saved as his files too.', 'charts'],
    ['What\u2019s in a slice', 'Point at the ring to see which seats are in it, closest first. Click for all of them.'],
    ['Party colors', 'Open a party\u2019s button for its five shades and some ready-made sets.'],
    ['Popular vote, held seats and more', 'JacksonJude\u2019s choices for the ring and the map are in Settings, under Results.', 'results'],
    ['Every election works offline', 'They arrive quietly in one small download. Keeping whole states is much faster too, and goes on after you close the window.', 'offline'],
  ]],
  ['1.5.0', 'December 24, 2026', [
    ['Settings in one window', 'Every choice by topic, with a light theme, larger text, and a button that puts it all back.', 'settings'],
    ['The same drawing in two tabs', 'Changes in one now show up in the other. Before, the last one saved erased the other\u2019s work.'],
    ['Undo survives a reload', 'Close the lid or the tab, come back, and Ctrl + Z still works.'],
    ['Backups to a folder', 'WarPig can keep a copy of everything in a folder, by itself.', 'backup'],
    ['Choose which states work offline', 'Keep any state in full, or all fifty, and see how much room they take.', 'offline'],
    ['See what a tap will fill', 'With the paint level on County or City, the whole place is outlined before you paint it.'],
    ['A better district list', 'It sorts by any column, shows people beside percents, and jumps to the next unfinished district.'],
    ['A second Details panel', 'Watch a district and a precinct at once, and choose which numbers show.', 'draw'],
    ['More shortcuts', 'Paint level, brush size, tools and views have keys. Press ? for the list.', 'keys'],
    ['Links remember where you were', 'The address keeps the year, the state and the view, so a copied link opens on the same map.'],
    ['Pick up where you left off', 'Your last drawing is one tap away on the first screen.'],
  ]],
]
const after = (a, b) => { const [p, q] = [a, b].map(v => v.split('.').map(Number)); for (let i = 0; i < 3; i++) if (p[i] !== q[i]) return p[i] > q[i]; return false }
export function news(since) {   // since: the version he last used, so only what changed after it shows
  const l = since ? NEWS.filter(([v]) => after(v, since)) : NEWS; S.seen = VERSION; keep(); if (!l.length) return
  const d = dialog(`<h2>What\u2019s new</h2>${l.map(([v, d, items]) => `<p class="dim" style="margin:14px 0 0">Version ${v}, ${d}</p><ul class="news">${items.map(([t, s, go]) => `<li><b>${t}</b><span>${s}</span>${go ? `<button data-show="${go}">Show Me</button>` : ''}</li>`).join('')}</ul>`).join('')}<div class="row"><button class="go1" data-x>Close</button></div>`)
  d.querySelectorAll('[data-show]').forEach(b => { b.onclick = () => { d.close(); play1(b.dataset.show) } })
}
// ---- a note about a problem. It goes nowhere until he sends it himself ----
const slips = (() => { try { return JSON.parse(localStorage.warpigLog || '[]') } catch { return [] } })()
function graphics() { try { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'), n = g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'none'; g?.getExtension('WEBGL_lose_context')?.loseContext(); return n } catch { return 'unknown' } }
async function facts() {
  const q = await navigator.storage?.estimate?.().catch(() => null), c = await caches?.keys?.().catch(() => []) ?? [], changed = Object.entries(FIRST_SET).filter(([k, v]) => JSON.stringify(S.set[k]) !== JSON.stringify(v)).map(([k]) => `${k} ${typeof S.set[k] === 'object' ? JSON.stringify(S.set[k]) : S.set[k]}`)
  return [`WarPig ${VERSION}, ${RELEASED}`, `When: ${new Date().toString()}`, `Browser: ${navigator.userAgent}`, `Window: ${innerWidth} by ${innerHeight}, ${devicePixelRatio}x, ${navigator.maxTouchPoints ? 'touch' : 'no touch'}`, `Graphics: ${graphics()}`, `Memory: ${navigator.deviceMemory ?? '?'} GB, ${navigator.hardwareConcurrency ?? '?'} cores`, `Screen: ${S.draw ? `drawing ${S.draw.st} ${S.draw.level}, ${S.draw.n} districts` : S.st ? `exploring ${S.st}` : 'national map'}, ${S.year}${S.cmp ? ` compared with ${S.cmp}` : ''}`, `Internet: ${navigator.onLine ? 'yes' : 'no'}. Offline files: ${c.join(', ') || 'none'}${q ? `, ${Math.round(q.usage / 1e6)} MB` : ''}`, `Changed settings: ${changed.join(', ') || 'none'}`, `Last errors: ${slips.length ? slips.slice(-8).map(x => `\n  ${x}`).join('') : 'none'}`].join('\n')
}
export async function report() {
  const f = await facts(), d = dialog(`<h2>Report a problem</h2><label>What happened?<textarea id="w" rows="4" maxlength="2000" placeholder="What you did, what you expected, and what you saw"></textarea></label><details><summary>What goes with it</summary><pre style="white-space:pre-wrap;font:calc(13px*var(--t)) ui-monospace,monospace">${esc(f)}</pre></details><p class="dim">Nothing is sent by itself. Copy the note, then send it to whoever set WarPig up for you. Your maps aren\u2019t in it.</p><div class="row"><button class="go1" id="cp">Copy the Note</button><button id="sv">Save as a File</button><button data-x>Close</button></div>`), all = () => `${d.querySelector('#w').value.trim() || '(no description)'}\n\n${f}\n`
  d.querySelector('#cp').onclick = async () => { try { await navigator.clipboard.writeText(all()); say('Copied'); d.querySelector('#cp').textContent = 'Copied' } catch { d.querySelector('details').open = true; d.querySelector('pre').textContent = all(); getSelection().selectAllChildren(d.querySelector('pre')) } }; d.querySelector('#sv').onclick = () => save('WarPig problem.txt', all())
}
