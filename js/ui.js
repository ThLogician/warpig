// Small helpers every screen shares: elements, menus, dialogs, files.
export const $ = s => document.getElementById(s)
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
export const num = n => Math.round(n).toLocaleString('en-US')
export const pct = (n, d = 1) => `${n.toFixed(d)}%`
export const word = (k, t) => `<button class="word" data-word="${k}" title="What it means">${t}</button>`   // a term he can tap for its meaning (js/words.js)
export const signed = (n, d = 1) => Math.abs(n) < .5 * 10 ** -d ? (0).toFixed(d) : `${n < 0 ? '\u2212' : '+'}${Math.abs(n).toFixed(d)}`
const menu = $('menu'), touching = new Set(); let owner = null, timer, early = false
export function shut() { const at = document.activeElement; if (owner && menu.contains(at)) at.matches(':focus-visible') ? owner.focus?.() : at.blur();   // back to its button for the keyboard. After a click, keys are for the map again
  if (owner) owner.setAttribute('aria-expanded', 'false'); owner = null; menu.hidden = true }
// rows: { t, s?, on?, off?, cut?, go, near? }  or  { html, bind }. near: what to do when he points at it, before he picks it
export const enter = () => menu.querySelector('button:not(:disabled),input')?.focus()   // for a menu opened from the keyboard
let side = false; export const again = rows => open(owner, rows, side)   // the same menu, with fresh rows
export function open(btn, rows, beside = false) {
  shut(); side = beside; clearTimeout(timer); early = touching.size > 0; owner = btn; btn.setAttribute('aria-expanded', 'true'); menu.textContent = ''
  for (const r of rows) {
    let e
    if (r.html) { e = document.createElement(r.tag ?? 'label'); e.innerHTML = r.html; r.bind?.(e) }
    else { e = document.createElement('button'); e.setAttribute('role', 'menuitemradio'); e.setAttribute('aria-checked', !!r.on); e.disabled = !!r.off; e.innerHTML = `<span>${r.i ? `<em aria-hidden="true">${r.i}</em>` : ''}${esc(r.t)}</span>${r.s != null ? `<small>${esc(r.s)}</small>` : ''}`; e.onclick = ev => { r.go(ev); if (!r.stay) shut() }; if (r.near) e.onpointerenter = e.onpointerdown = e.onfocus = () => r.near() }
    if (r.cut) e.classList.add('cut'); menu.append(e)
  }
  menu.hidden = false; const b = btn.getBoundingClientRect(), m = menu.getBoundingClientRect()
  menu.style.left = `${Math.max(4, Math.min(side ? b.right + 2 : b.left, innerWidth - m.width - 4))}px`; menu.style.top = `${Math.max(4, Math.min(side ? b.top : b.bottom, innerHeight - m.height - 8))}px`
}
// Opens under a mouse at once. By touch the first tap opens it, and tapping again steps to the next choice.
export function menuButton(btn, rows, step) {
  btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false')
  btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(timer); open(btn, rows()) } })
  btn.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later() })
  btn.addEventListener('click', e => { const was = owner === btn; if (e.pointerType === 'mouse' || was) { if (step) { step(e); if (was || e.pointerType === 'mouse') open(btn, rows()) } else was && e.pointerType !== 'mouse' ? shut() : open(btn, rows()) } else open(btn, rows()); if (e.detail === 0 && owner === btn) enter() })
}
menu.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key], l = [...menu.querySelectorAll('button:not(:disabled),input')], i = l.indexOf(document.activeElement); if (!k || document.activeElement.type === 'range') return; e.preventDefault(); e.stopPropagation(); l[(i + k + l.length) % l.length]?.focus() })
export const later = () => { timer = setTimeout(() => { if (!menu.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') shut() }, 180) }
menu.addEventListener('pointerenter', () => clearTimeout(timer)); menu.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later() })
// A menu that opens under a pressed finger ignores that finger lifting. And a tap outside an open menu only closes it: it never paints the map underneath.
addEventListener('pointerdown', e => { early = false; if (e.pointerType !== 'mouse') touching.add(e.pointerId); if (owner && !menu.contains(e.target) && !owner.contains(e.target)) { shut(); if ($('map').contains(e.target)) e.stopPropagation() } }, true)
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => touching.delete(e.pointerId), true)
menu.addEventListener('click', e => { if (early && e.detail) { e.stopPropagation(); e.preventDefault() } }, true)
export const menuOpen = () => owner
export function dialog(html, bind) { const d = $('dlg'); d.innerHTML = html; bind?.(d); if (!d.open) { d.showModal(); if (d.scrollTop && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) d.scrollTop = 0 } d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) d.close() }; return d }
export function save(name, body, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
// One line at the bottom with one thing to do. It waits there until he does it or waves it away
export function chip(t, act, go) { const e = $('chip'); if (!t) { e.hidden = true; return } e.innerHTML = `<span>${esc(t)}</span>${act ? `<button class="go1" data-go>${esc(act)}</button>` : ''}<button data-no aria-label="Dismiss">\u2715</button>`; e.hidden = false; e.onclick = v => { const b = v.target.closest('button'); if (!b) return; e.hidden = true; if ('go' in b.dataset) go() } }
// The ring in the top bar while something is on its way. Quick things never show it
let coming = 0, soon; export function during(p) { coming++; soon ??= setTimeout(() => { $('busy').hidden = false }, 260); const done = () => { if (--coming) return; clearTimeout(soon); soon = null; $('busy').hidden = true }; p.then(done, done); return p }
let quiet
export function say(t, stay) { const s = $('says'); s.textContent = t; s.style.opacity = 1; clearTimeout(quiet); if (!stay) quiet = setTimeout(() => { s.style.opacity = 0 }, 2600) }
// Good news, one at a time. Words someone wrote for him wait for a tap, so he can't miss them.
const news = []; let telling = false
export function cheer(c) { const i = c.first ? news.findIndex(x => !x.first) : -1; i < 0 ? news.push(c) : news.splice(i, 0, c); if (!telling) tell() }   // first: ahead of anything smaller still waiting its turn
function tell() {
  const e = $('cheer'), c = news[0]; if (!c) { telling = false; e.hidden = true; return } telling = true
  if (c.long) { e.hidden = true; if ($('dlg').open) return setTimeout(tell, 500); news.shift(); const d = dialog(`<div class="win m3">${c.icon}<div><p class="dim">${esc(c.small)}</p><h2>${esc(c.title)}</h2></div></div>${c.text ? `<p class="letter">${esc(c.text)}</p>` : ''}<div class="row"><button class="go1" data-x>Close</button></div>`); return d.addEventListener('close', () => setTimeout(tell, 300), { once: true }) }
  if ($('dlg').open) { e.hidden = true; return setTimeout(tell, 500) }   // wait until he can see it
  news.shift(); e.innerHTML = `${c.icon}<div><small>${esc(c.small)}</small><b>${esc(c.title)}</b><span>${esc(c.text)}</span></div>`; e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(cheer.t); cheer.t = setTimeout(tell, news.length ? 2600 : 4200)
}
$('cheer').onclick = () => { clearTimeout(cheer.t); tell() }
// The card beside the map. While drawing it can take the right column ('r') or the left one ('l') instead, so nothing covers the map
export function note(html, bind, dock) { const n = $('note'); for (const k of ['r', 'l']) document.body.classList.toggle('dock' + k, !!html && k === dock && innerWidth > 640); if (!html) { n.hidden = true; n.textContent = ''; return } n.innerHTML = html; n.hidden = false; bind?.(n); return n }
