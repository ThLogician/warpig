// A walk around the screen, one thing at a time, like the tour on Dave's. Arrow keys, Enter and Esc work too.
import { $, esc, shut } from './ui.js'
import { S, keep } from './model.js'
const touch = () => matchMedia('(pointer: coarse)').matches, two = () => S.set.move === 'two'
// at: what it points to. If that isn't on this screen, the stop is left out
const STOPS = {
  explore: [
    { at: '#us', t: 'Every race on one map', s: () => `${touch() ? 'Tap' : 'Point at'} a state for its numbers${touch() ? ', and tap it again' : ', and click it'} to go in. Dark means safe, light means close.` },
    { at: '#slide', t: 'Any election since 1788', s: 'Drag the slider to change the year. The button at its left plays them one after another.' },
    { at: '#bKind', t: 'Six offices', s: 'President, Senate, governor and House, and every state\u2019s own Senate and House. The T key steps through them.' },
    { at: '#ring', t: 'The ring', s: 'Every seat, from safe to close. Point at a slice to see which ones are in it.' },
    { at: '#party', t: 'Parties', s: 'Open a party for its colors and its shades.' },
    { at: '#bCompare', t: 'Compare', s: 'Put any two elections side by side and see how far every race moved.' },
    { at: '#bCopy', t: 'Make your own results', s: 'Copy any election, then click states to hand them to someone else. JacksonJude\u2019s files open here too.' },
    { at: '#bMaps', t: 'Your maps', s: 'Drawings and results maps are kept here, on this computer. Open a file from Dave\u2019s from here as well.' },
    { at: '#bExplore', t: 'More to try', s: 'Each state\u2019s redistricting rules, challenges, election night, and what-if voting systems.' },
    { at: '#bSettings', t: 'Settings', s: 'A light theme, larger text, the margins that count as safe, and what WarPig opens to.' },
    { at: '#us', t: 'Ready to draw?', s: 'Open any state and choose Draw Districts. There\u2019s a tour of that screen too.', act: ['Draw Virginia', 'draw'] },
  ],
  draw: [
    { at: '#map', t: 'Paint the map', s: () => two() ? `${touch() ? 'One finger paints. Two fingers move the map and zoom.' : 'Click or drag to paint. Hold Space and drag to move the map, or use two fingers on the touchpad.'}` : 'Click or drag to paint with the brush. The hand moves the map, as on Dave\u2019s.' },
    { at: '#left', t: 'Pick a district first', s: 'Choose one here, then paint. People, deviation and lean change as you go. The lock keeps a finished district safe.' },
    { at: '#bar .set', also: '#bar .lvlm', t: 'Paint level', s: 'County and City fill in a lot at once. Block splits a precinct, and Precinct then fills each part of it on its own.' },
    { at: '#bar .tb', t: 'Hand, brush and eraser', s: 'The arrow beside the brush has its sizes. Undo and redo are next to it.' },
    { at: '#rail', t: 'Panels', s: 'Districts, Colors, Layers, Custom Layers and Zoom, then settings, votes, exports and sharing. Custom Layers lays a map from Dave\u2019s over this one, to trace.' },
    { at: '.rounds.r1', t: 'The land', s: 'Streets, topographic, satellite or mountains, each precinct\u2019s lean, and 3D.' },
    { at: '#info', t: 'Details', s: 'The district you\u2019re painting, or any precinct, county or city you point at. The gear chooses what it lists.' },
    { at: '#bar .vw', t: 'Measure it', s: 'Statistics, Analyze, Compare and Advanced, with the scores Dave\u2019s uses. Tap a score\u2019s name to see what it means.' },
    { at: '#bar [data-m=actions]', also: '#bar .more', t: 'Map Actions', s: 'Rename, copy, share, export for Dave\u2019s, or go back to an earlier version.' },
    { at: '#bSource', t: 'It saves by itself', s: 'Close it any time. Your drawing will be under the map button at the top left.' },
  ],
}
let box = null, list = [], n = 0, back = null
const seen = s => { for (const q of [s.at, s.also]) { const e = q && document.querySelector(q), r = e?.getBoundingClientRect(); if (r?.width > 4 && r.height > 4 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight) return r } }
export const touring = () => !!box
export function end() { if (!box) return; box.remove(); box = null; removeEventListener('keydown', keys, true); removeEventListener('resize', place); back?.isConnected && back.focus?.({ preventScroll: true }); back = null }
function keys(e) {
  if (!box) return; const k = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (e.key === 'Tab') { const l = [...box.querySelectorAll('button')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); return e.stopPropagation() }
  if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopPropagation(); if (k) { e.preventDefault(); step(k) } else if (e.key === 'Escape') { e.preventDefault(); end() } else if (!['Enter', ' '].includes(e.key)) e.preventDefault()
}
const step = k => { if (n + k < 0) return; if (n + k >= list.length) return end(); n += k; show() }
function place() {
  if (!box) return; const s = list[n], r = seen(s); if (!r) return; const spot = box.firstChild, card = box.lastChild, m = 6, W = innerWidth, H = innerHeight, x0 = Math.max(4, r.left - m), y0 = Math.max(4, r.top - m), x1 = Math.min(W - 4, r.right + m), y1 = Math.min(H - 4, r.bottom + m)
  Object.assign(spot.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` })
  const w = card.offsetWidth, h = card.offsetHeight, g = 14, clamp = (v, hi) => Math.max(8, Math.min(v, hi - 8)), big = (x1 - x0) * (y1 - y0) > W * H * .3   // under it if there's room, then above or beside. Inside the map when it fills the screen
  const [x, y] = big && y1 + g + h > H ? [(x0 + x1 - w) / 2, y1 - h - 24] : y1 + g + h < H ? [(x0 + x1 - w) / 2, y1 + g] : y0 - g - h > 0 ? [(x0 + x1 - w) / 2, y0 - g - h] : x1 + g + w < W ? [x1 + g, (y0 + y1 - h) / 2] : [x0 - g - w, (y0 + y1 - h) / 2]
  card.style.left = `${clamp(x, W - w)}px`; card.style.top = `${clamp(y, H - h)}px`
}
function show() {
  const s = list[n], last = n === list.length - 1, t = typeof s.s === 'function' ? s.s() : s.s
  box.lastChild.innerHTML = `<b id="tourT">${esc(s.t)}</b><p id="tourS">${esc(t)}</p><div class="row"><span>${n + 1} of ${list.length}</span>${n ? '<button data-t="-1">Back</button>' : ''}${last ? s.act ? `<button data-t="0">Done</button><button class="go1" data-act>${s.act[0]}</button>` : '<button class="go1" data-t="0">Done</button>' : '<button data-t="0">Skip</button><button class="go1" data-t="1">Next</button>'}</div>`
  place(); box.querySelector('.go1').focus({ preventScroll: true })
}
export async function tour(which = S.draw ? 'draw' : 'explore') {
  end(); shut(); const { home, begin } = await import('./app.js').then(a => ({ home: a.toHome, begin: a.toDraw })); $('dlg').open && $('dlg').close(); await home(which); list = STOPS[which].filter(seen); if (!list.length) return; n = 0; back = document.activeElement; S.set.toured = 1; keep()
  box = document.createElement('div'); box.id = 'tour'; box.innerHTML = '<div class="spot"></div><div class="card" role="dialog" aria-modal="true" aria-labelledby="tourT" aria-describedby="tourS"></div>'; document.body.append(box); addEventListener('keydown', keys, true); addEventListener('resize', place)
  box.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if ('act' in b.dataset) { end(); return begin() } const k = +b.dataset.t; k ? step(k) : end() }; for (const k of ['pointerdown', 'wheel']) box.addEventListener(k, e => e.stopPropagation(), { passive: true }); show()
}
