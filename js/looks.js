// Looks he unlocks: the colors, borders, labels and brush of the maps. The parties keep their own colors.
import { S, play, keep } from './model.js'
import { STANDARD } from './course.js'
const BASE = {
  back: '#000', land: '#6f7178', pale: '#26272c', none: '#6C6E74', line: '#101116', fine: '#000', fineO: 1, county: '#000', countyO: .4, water: '#1e4e6c', stream: '#4d93bd', house: '#dcd6cb', glow: null, ink: '#f2f2f2', soft: '#b9b9b9',
  shadow: 'rgba(0,0,0,.75)', high: 'rgba(255,255,255,.5)', accent: 'rgba(0,0,0,.35)', label: ['#fff', 'rgba(0,0,0,.72)'], town: ['#f4f1ea', 'rgba(0,0,0,.72)'], cname: ['#c9c4b8', 'rgba(0,0,0,.72)'],
  hues: ['#e8b84a', '#5fa8d3', '#c26a5a', '#7fb069', '#a98bd0', '#e08e45', '#4fb3a5', '#d487a8', '#9aa84f', '#7d93e0', '#c9a27a', '#64b96a'], more: k => `hsl(${(k * 137.5) % 360} ${48 + k % 3 * 8}% ${56 + k % 4 * 5}%)`,
  mark(x, p, r) { x.lineWidth = 3.5; x.strokeStyle = '#0009'; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.stroke(); x.lineWidth = 1.6; x.strokeStyle = '#fff'; x.stroke() },
}
const any = f => Object.entries(play.c).filter(([k, c]) => c.m && f(k, c)).length, states = () => new Set(Object.entries(play.c).filter(([k, c]) => c.m && /^[A-Z]{2}\./.test(k)).map(([k]) => k.slice(0, 2))).size, ours = () => STANDARD.filter(d => play.c[`VA.${d.id}`]?.m).length
const LIST = [
  { id: '', name: 'Standard', have: () => 1, want: 1, need: () => '' },
  { id: 'blue', name: 'Blueprint', have: () => any(() => true), want: 5, need: () => `Earn 5 medals. ${any(() => true)} so far.`,
    back: '#0b2550', land: '#123468', pale: '#0f2c5b', none: '#31507f', line: '#f4f8ff', fine: '#cfe0ff', fineO: .55, county: '#cfe0ff', countyO: .36, water: '#081c3e', stream: '#7fb0f0', house: '#a9c8f5', ink: '#ffffff', soft: '#bcd3f7', shadow: 'rgba(3,14,38,.65)', high: 'rgba(190,215,255,.32)', accent: 'rgba(3,14,38,.3)', label: ['#fff', 'rgba(8,28,62,.88)'], town: ['#dbe8ff', 'rgba(8,28,62,.85)'], cname: ['#9fbdec', 'rgba(8,28,62,.8)'],
    hues: ['#2b62b8', '#1b4488', '#3f7ccf', '#22539f', '#5590dc', '#173a78', '#3369bd', '#4a86d4', '#1f4c95', '#6a9fe4', '#285bab', '#3b74c7'], more: k => `hsl(${210 + k * 7 % 14} 58% ${30 + k * 11 % 6 * 6}%)`,
    mark(x, p, r) { x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.setLineDash([6, 4]); x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.stroke(); x.setLineDash([]); x.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(p.x + a * (r - 4), p.y + b * (r - 4)); x.lineTo(p.x + a * (r + 8), p.y + b * (r + 8)) } x.stroke() } },
  { id: 'atlas', name: 'Old Atlas', have: states, want: 5, need: () => `Earn medals in 5 states. ${states()} so far.`,
    back: '#e6d8b8', land: '#efe4c8', pale: '#f3ead2', none: '#d8c9a6', line: '#4a2f1d', fine: '#7a5a3a', fineO: .8, county: '#6b4a2e', countyO: .5, water: '#a9c3c4', stream: '#7c9fa6', house: '#f6ecd2', glow: ['#fff7df', 7, 3, .6], ink: '#2e1c10', soft: '#6b4a2e', shadow: 'rgba(84,56,28,.62)', high: 'rgba(255,250,232,.55)', accent: 'rgba(110,76,40,.3)', label: ['#2e1c10', 'rgba(246,237,214,.92)'], town: ['#3c2817', 'rgba(246,237,214,.88)'], cname: ['#7a5a3a', 'rgba(246,237,214,.8)'],
    hues: ['#d8a49b', '#a8c2a0', '#e3cd93', '#a6bccb', '#cbb0cf', '#dfb288', '#9dc0b2', '#d6b3a2', '#c3c68d', '#b1b4d3', '#d9c39d', '#a5c7a0'], more: k => `hsl(${(k * 137.5) % 360} 34% ${70 + k % 3 * 4}%)`,
    mark(x, p, r) { x.strokeStyle = '#4a2f1d'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.stroke(); x.lineWidth = .8; x.beginPath(); x.arc(p.x, p.y, r + 4, 0, 7); x.stroke(); x.fillStyle = '#4a2f1d'; x.beginPath(); x.arc(p.x, p.y, 2.5, 0, 7); x.fill() } },
  { id: 'night', name: 'Night Glow', have: () => any((_, c) => c.m >= 3), want: 10, need: () => `Win 10 golds. ${any((_, c) => c.m >= 3)} so far.`,
    back: '#04050b', land: '#171a2b', pale: '#10121f', none: '#2a2e45', line: '#8df5ff', fine: '#9fb6ff', fineO: .35, county: '#9fb6ff', countyO: .22, water: '#060a18', stream: '#2f7fb0', house: '#4a5480', glow: ['#21d4ff', 11, 8, .8], ink: '#eaffff', soft: '#8fc9d6', shadow: 'rgba(0,0,0,.7)', high: 'rgba(150,190,255,.22)', accent: 'rgba(0,0,0,.3)', label: ['#eaffff', 'rgba(4,6,14,.88)'], town: ['#bfe9f2', 'rgba(4,6,14,.85)'], cname: ['#7fa0c4', 'rgba(4,6,14,.8)'],
    hues: ['#3b2a63', '#17455a', '#5a2147', '#1f5142', '#4a3a1d', '#25347a', '#5c2a2a', '#1d5a5c', '#4d2466', '#3a4d1f', '#2a4a6e', '#6a3a1c'], more: k => `hsl(${(k * 137.5) % 360} 42% ${22 + k % 3 * 4}%)`,
    mark(x, p, r) { x.save(); x.shadowColor = '#21d4ff'; x.shadowBlur = 14; x.strokeStyle = '#d6fbff'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.stroke(); x.stroke(); x.restore() } },
  { id: 'va', name: 'Virginia Colors', have: ours, want: 12, need: () => `Earn a medal in all twelve Virginia challenges. ${ours()} so far.`,
    back: '#0c1a45', land: '#8f97ab', pale: '#1a2b60', none: '#7b8396', line: '#0b1536', fine: '#0b1536', fineO: 1, county: '#0b1536', countyO: .42, water: '#16306e', stream: '#3d6fc0', house: '#e6eaf2', ink: '#ffffff', soft: '#c9d6ea', shadow: 'rgba(8,14,40,.7)', high: 'rgba(255,255,255,.42)', accent: 'rgba(8,14,40,.3)', label: ['#fff', 'rgba(10,20,54,.85)'], town: ['#f6f1ea', 'rgba(10,20,54,.82)'], cname: ['#ccd6ea', 'rgba(10,20,54,.75)'],
    hues: ['#2f5fb3', '#c4314b', '#f1ebe0', '#e2ab45', '#7fa6d9', '#8e2a3e', '#c9d6ea', '#5f8f63', '#e7a0ab', '#31457f', '#d8c08a', '#9cb8dc'], more: k => ['#2f5fb3', '#c4314b', '#f1ebe0', '#e2ab45', '#7fa6d9', '#8e2a3e', '#c9d6ea', '#5f8f63', '#e7a0ab', '#31457f', '#d8c08a', '#9cb8dc'][k * 5 % 12],
    mark(x, p, r) { const s = Math.max(r, 13); x.lineWidth = 1.4; x.strokeStyle = '#8e2a3e'; for (let i = 0; i < 4; i++) { x.save(); x.translate(p.x, p.y); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(0, -s * .22); x.bezierCurveTo(-s * .75, -s * .4, -s * .5, -s * 1.15, 0, -s * .95); x.bezierCurveTo(s * .5, -s * 1.15, s * .75, -s * .4, 0, -s * .22); x.fillStyle = 'rgba(255,250,244,.5)'; x.fill(); x.stroke(); x.restore() } x.fillStyle = '#d8c05a'; x.beginPath(); x.arc(p.x, p.y, s * .16, 0, 7); x.fill() } },
]
// Red through white to blue for precincts. Both sides use the same lightness and strength, step for step, so neither looks louder.
const TONES = Array.from({ length: 201 }, (_, i) => {
  const m = i - 100, t = Math.min(1, Math.abs(m) / 78), l = .955 - .575 * t ** .86, c = .168 * Math.min(1, t * 2.1) ** .85 * (1 - .18 * t), h = (m > 0 ? 262 : 24) * Math.PI / 180, a = c * Math.cos(h), b = c * Math.sin(h)
  const L = (l + .3963377774 * a + .2158037573 * b) ** 3, M = (l - .1055613458 * a - .0638541728 * b) ** 3, S_ = (l - .0894841775 * a - 1.291485548 * b) ** 3, rgb = [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S_, -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S_, -.0041960863 * L - .7034186147 * M + 1.707614701 * S_]
  return '#' + rgb.map(v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))).toString(16).padStart(2, '0')).join('')
})
export const leanTone = m => TONES[Math.round(Math.max(-100, Math.min(100, m))) + 100]
export const LOOKS = LIST.map(l => { const o = { ...BASE, ...l }; o.art = () => `<svg viewBox="0 0 160 92" class="art" aria-hidden="true"><rect width="160" height="92" fill="${o.back}"/>${o.glow ? `<path d="M22 70L52 30l34-10 50 24-8 28-46 8z" fill="none" stroke="${o.glow[0]}" stroke-width="7" stroke-opacity=".35" stroke-linejoin="round"/>` : ''}<g stroke="${o.line}" stroke-width="2.200" stroke-linejoin="round"><path d="M22 70L52 30l12 16-6 30z" fill="${o.hues[0]}"/><path d="M52 30l34-10 6 22-28 4z" fill="${o.hues[1]}"/><path d="M86 20l50 24-24 10-20-12z" fill="${o.hues[2]}"/><path d="M64 46l28-4 20 12-12 24-42-2z" fill="${o.hues[3]}"/><path d="M136 44l-8 28-28 6 12-24z" fill="${o.hues[4]}"/></g></svg>`; return o })
export const open = l => l.have() >= l.want
// A light screen puts a light map behind the Standard look. The looks he earns keep their own.
const SUN = { ...LOOKS[0], sun: 1, back: '#dde1e7', land: '#b4b8c1', pale: '#cdd1d8', none: '#a4a8b1', county: '#1b1c21', countyO: .42, water: '#a5c3da', stream: '#3f7fae', shadow: 'rgba(30,32,44,.62)', high: 'rgba(255,255,255,.62)', accent: 'rgba(30,32,44,.22)', label: ['#fff', 'rgba(20,22,30,.78)'], town: ['#26272c', 'rgba(255,255,255,.82)'], cname: ['#474a53', 'rgba(255,255,255,.74)'] }
const noon = matchMedia('(prefers-color-scheme: light)'); noon.addEventListener?.('change', () => { if (S.set.theme === 'auto') put() })
export const light = () => S.set.theme === 'light' || S.set.theme === 'auto' && noon.matches
export const big = () => ({ large: 1.14, largest: 1.28 })[S.set.text] ?? 1
export const LOOK = () => { const l = LOOKS.find(l => l.id === S.set.look && open(l)) ?? LOOKS[0]; return l.id || !light() ? l : SUN }
// Dark or light writing, whichever shows up better on a color
export const inkOn = h => { const hsl = /^hsl.* ([\d.]+)%\)$/.exec(h); if (hsl) return +hsl[1] > 48 ? '#111' : '#fff'; const v = [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }), y = .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; return y > .19 ? '#111' : '#fff' }
export const hueOf = k => { const l = LOOK(); return k <= l.hues.length ? l.hues[k - 1] : l.more(k) }
export function wear(id) { const l = LOOKS.find(x => x.id === id); if (!l || !open(l)) return; S.set.look = id; keep(); put() }
export const put = () => { const h = document.documentElement; document.body.dataset.look = LOOK().id; h.dataset.theme = light() ? 'light' : 'dark'; h.style.setProperty('--t', big()); document.querySelector('meta[name=theme-color]')?.setAttribute('content', light() ? '#ffffff' : '#333333'); dispatchEvent(new Event('look')) }
