// Achievements: collections, skills, a career, the calendar, some that stay hidden, and secret ones written for him by someone else.
import { STATES, play, keepPlay, today, dayOf } from './model.js'
import { STANDARD, PACKS } from './course.js'
import { esc, cheer } from './ui.js'

// ---- medals and badges, drawn ----
const METAL = [null, ['#f0b48a', '#b56b3a', '#6d3a1a'], ['#ffffff', '#b9c2cc', '#69737e'], ['#fff2b8', '#e8b53a', '#9a6a10'], ['#ffffff', '#a9e3ea', '#5a7fb0']]
let ids = 0
const shine = (k, id) => `<radialGradient id="${id}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="${METAL[k][0]}"/><stop offset=".5" stop-color="${METAL[k][1]}"/><stop offset="1" stop-color="${METAL[k][2]}"/></radialGradient>`
// A medal with two ridges on it. Empty when k is 0.
export function medalSVG(k, size = 26) {
  const id = `m${++ids}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48" width="${size * 40 / 48}" height="${size}" class="medal" aria-hidden="true">${k ? `<defs>${shine(k, id)}</defs><path d="M9 1h9l5 15-9 5z" fill="#7d2434"/><path d="M31 1h-9l-5 15 9 5z" fill="#b8324a"/><circle cx="20" cy="31" r="15.5" fill="url(#${id})" stroke="${METAL[k][2]}"/><circle cx="20" cy="31" r="12" fill="none" stroke="#fff" stroke-opacity=".55"/><path d="M11 37l6.500-11 4 6.500 2.500-3.500 5 8z" fill="${METAL[k][2]}" fill-opacity=".75"/>${k === 4 ? '<path d="M31 17l1.300 3.200 3.200 1.300-3.200 1.300L31 26l-1.300-3.200-3.200-1.300 3.200-1.300z" fill="#fff"/>' : ''}` : '<circle cx="20" cy="25" r="14.5" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="2" stroke-dasharray="3.500 3"/>'}</svg>`
}
const GLYPH = {
  set: '<path d="M9 13l7-3 8 3 7-3v18l-7 3-8-3-7 3zM16 10v18M24 13v18" fill="none" stroke-width="2"/>', skill: '<path d="M20 9l3.300 7 7.700.900-5.700 5.200 1.500 7.600L20 26l-6.800 3.700 1.500-7.600L9 16.900l7.700-.900z"/>', life: '<path d="M10 29V21h5v8zM17.500 29V15h5v14zM25 29V10h5v19z"/>',
  odd: '<ellipse cx="20" cy="20" rx="11" ry="8.500" fill="none" stroke-width="2.200"/><ellipse cx="16.200" cy="20" rx="1.900" ry="3.200"/><ellipse cx="23.800" cy="20" rx="1.900" ry="3.200"/>', heart: '<path d="M20 30C9 22.500 9.500 12 15.500 11.500c2.300-.200 3.800 1.300 4.500 3 .700-1.700 2.200-3.200 4.500-3C30.500 12 31 22.500 20 30z"/>',
  od: '<path d="M20 19c-5-1.500-6.500-6-4-9.500l4 2.500 4-2.500c2.500 3.500 1 8-4 9.500zM20 21c5 1.500 6.500 6 4 9.500L20 28l-4 2.500c-2.500-3.500-1-8 4-9.500zM19 20c-1.500 5-6 6.500-9.500 4l2.500-4-2.500-4c3.500-2.500 8-1 9.500 4zM21 20c1.500-5 6-6.500 9.500-4L28 20l2.500 4c-3.500 2.500-8 1-9.500-4z"/>', dt: '<path d="M8 14c4-2 8-1.500 12 .500 4-2 8-2.500 12-.500 0 9-3.500 13-7 13-2.500 0-3.500-2-5-2s-2.500 2-5 2c-3.500 0-7-4-7-13zm5 4.500c1.500 2 3.500 2 5 .500-1.500-1.500-3.500-1.500-5-.500zm14 0c-1.500-1-3.500-1-5 .500 1.500 1.500 3.500 1.500 5-.500z" fill-rule="evenodd"/>', th: '<path d="M20 8l12 6v2H8v-2zM10 18h3.500v9H10zM18.200 18h3.600v9h-3.600zM26.500 18H30v9h-3.500zM8 29h24v2.500H8z"/>', hr: '<path d="M12 9h16a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3zm2.500 3.500a2 2 0 1 0 .010 0zm11 0a2 2 0 1 0 .010 0zM20 18a2 2 0 1 0 .010 0zm-5.500 5.500a2 2 0 1 0 .010 0zm11 0a2 2 0 1 0 .010 0z" fill-rule="evenodd"/>',
}
export function badgeSVG(b, k, size = 52) {   // a six-sided patch in the metal he has reached
  const id = `m${++ids}`, ink = k ? METAL[k][2] : '#6e6f77', day = b.on && /^\d/.test(b.on) ? +b.on.slice(3) : null
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}" class="patch" aria-hidden="true">${k ? `<defs>${shine(k, id)}</defs>` : ''}<path d="M20 1.500l16 9.250v18.500L20 38.500 4 29.250v-18.500z" fill="${k ? `url(#${id})` : '#2b2c31'}" stroke="${ink}" stroke-width="1.500" stroke-linejoin="round"/><g fill="${ink}" stroke="${ink}" stroke-width="0" stroke-linejoin="round">${b.kind === 'day' ? `<path d="M10 11h20v4H10z"/><text x="20" y="27.500" text-anchor="middle" font-size="12.500" font-family="Head,serif">${day ?? '\u2713'}</text>` : b.unknown ? '<text x="20" y="27" text-anchor="middle" font-size="19" font-family="Head,serif">?</text>' : (GLYPH[b.icon ?? b.kind] ?? GLYPH.skill)}</g></svg>`
}

// ---- what he has done so far ----
const got = (k, m = 1) => (play.c[k]?.m ?? 0) >= m, L = play.life
export const inState = (st, m = 1) => STANDARD.filter(d => got(`${st}.${d.id}`, m)).length
export const medals = (m = 1) => Object.values(play.c).filter(c => c.m >= m).length
export const inPack = (p, m = 1) => p.list.filter(d => got(`${p.id}.${d.id}`, m)).length
const steps = (v, l) => l.filter(x => v >= x).length, ALL = Object.keys(STATES), short = n => n >= 1e9 ? `${+(n / 1e9).toFixed(1)} billion` : n >= 1e6 ? `${+(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} million` : Math.floor(n).toLocaleString('en-US')

// ---- the lists. at: which metal he has reached, 0 to 4. next: how far along he is ----
const SETS = [
  ['thirteen', 'Original Thirteen', 'The first thirteen states.', 'CT DE GA MD MA NH NJ NY NC PA RI SC VA'], ['common', 'The Commonwealths', 'The four states that call themselves commonwealths.', 'KY MA PA VA'], ['claim', 'Virginia’s Children', 'Virginia, and the states made from land it once claimed.', 'VA WV KY OH IN IL MI WI'],
  ['trail', 'Appalachian Trail', 'All fourteen states on the trail.', 'GA NC TN VA WV MD PA NJ NY CT MA VT NH ME'], ['neweng', 'New England', 'Six states, and a lot of town lines.', 'CT ME MA NH RI VT'], ['lakes', 'Great Lakes', 'Every state with a lakeshore.', 'IL IN MI MN NY OH PA WI'], ['gulf', 'Gulf Coast', 'Texas to Florida.', 'AL FL LA MS TX'], ['corners', 'Four Corners', 'The four states that meet at a point.', 'AZ CO NM UT'], ['pacific', 'Pacific States', 'Everything with a western shore.', 'AK CA HI OR WA'],
  ['swing', 'Swing States', 'The seven battlegrounds of 2024.', 'AZ GA MI NV NC PA WI'], ['big', 'The Big Four', 'The four states with the most House seats.', 'CA FL NY TX'], ['one', 'One-Seat Wonders', 'The six states with a single House seat.', 'AK DE ND SD VT WY'], ['fifty', 'All Fifty', 'The whole map.', ALL.join(' ')],
].map(([id, name, text, l]) => {
  const s = l.split(' '), WANT = [x => inState(x) >= 1, x => inState(x) >= 6, x => inState(x) >= 12, x => inState(x, 3) >= 12], SAY = ['A medal in each', 'Six medals in each', 'All twelve medals in each', 'All twelve golds in each']
  return { id, name, text, kind: 'set', levels: 4, at: () => { let k = 0; while (k < 4 && s.every(WANT[k])) k++; return k }, next: k => k > 3 ? null : [s.filter(WANT[k]).length, s.length, SAY[k], s.length > 14 ? '' : s.join(' ')] }
})
const F = f => x => x?.F && x.done ? +!!f(x.F, x) : 0, once = (id, name, text, at, icon) => ({ id, name, text, kind: 'skill', levels: 1, at, icon })
const SKILLS = [
  once('first', 'First Medal', 'Earn a medal.', () => +(medals() > 0)), once('gold', 'First Gold', 'Earn a gold.', () => +(medals(3) > 0)),
  once('hundred', 'Perfect Hundred', 'Finish a map that scores 100 on any of Dave’s five ratings.', F(f => Object.values(f.r).includes(100))), once('whole', 'Not One Split', 'Finish a map with no split counties, in a state with four or more districts.', F(f => f.n >= 4 && !f.split)), once('nose', 'On the Nose', 'Finish a map of four or more districts with populations within 0.1% of each other.', F(f => f.n >= 4 && f.range <= .1)),
  once('both', 'Both Sides Now', 'Win gold in both Blue Brush and Red Brush in the same state.', () => +ALL.some(s => got(`${s}.blue`, 3) && got(`${s}.red`, 3))), once('twelve', 'Twelve for Twelve', 'Earn a medal in all twelve challenges of one state.', () => +ALL.some(s => inState(s) === 12)), once('sweep', 'Clean Sweep', 'Win gold in all twelve challenges of one state.', () => +ALL.some(s => inState(s, 3) === 12)),
  once('quick', 'Quick Hands', 'Win gold in the Speed Round in five states.', () => +(ALL.filter(s => got(`${s}.speed`, 3)).length >= 5)), once('long', 'The Long Haul', 'Finish a Marathon.', () => +ALL.some(s => got(`${s}.marathon`))), once('better', 'Personal Best', 'Beat one of your own records.', x => +!!x?.broke), once('alone', 'No Help Needed', 'Win a gold without opening a hint.', x => +!!(x?.m >= 3 && x.fresh && !x.now.h && !x.now.x)),
  ...PACKS.map(p => ({ id: p.id, name: p.name, text: `Every challenge in the ${p.name} pack.`, kind: 'skill', icon: p.id, levels: 4, at: () => { let k = 0; while (k < 4 && inPack(p, k + 1) === p.list.length) k++; return k }, next: k => k > 3 ? null : [inPack(p, k + 1), p.list.length, `${['A medal', 'Silver', 'Gold', 'Platinum'][k]} in all ${p.list.length}`] })),
]
const life = (id, name, unit, l, v, say = short) => ({ id, name, text: `${unit}.`, kind: 'life', levels: l.length, at: () => steps(v(), l), next: k => k >= l.length ? null : [Math.min(v(), l[k]), l[k], `${say(v())} of ${say(l[k])}`] })
const LIFE = [
  life('medals', 'Medal Count', 'Challenges with a medal', [10, 75, 250, 500], () => medals()), life('golds', 'Gold Rush', 'Gold medals', [5, 40, 150, 350], () => medals(3)), life('maps', 'Mapmaker', 'Maps finished', [5, 25, 100, 300], () => L.f ?? 0), life('road', 'Road Trip', 'States with a medal', [5, 20, 50], () => ALL.filter(s => inState(s)).length),
  life('brush', 'Brushwork', 'Strokes of the brush', [1000, 10000, 50000, 150000], () => L.s ?? 0), life('people', 'Movers', 'People moved from one district to another. The whole country is 331 million', [1e7, 1e8, 331449281, 1e9], () => L.q ?? 0), life('daily', 'Every Day Counts', 'Daily challenges finished', [3, 20, 75, 250], () => Object.keys(play.daily).length), life('days', 'Regular', 'Days played', [3, 14, 60, 200], () => play.days.length), life('hours', 'Burning Daylight', 'Hours at the map', [2, 12, 50, 150], () => Math.floor((L.sec ?? 0) / 360) / 10, n => String(+n.toFixed(1))),
]
const vote = y => { const d = dayOf(y); return today(d) }
const DAYS = [
  ['01-01', 'New Year’s Map', 'January 1.'], ['01-20', 'Inauguration Day', 'January 20, when presidents take office.'], ['02-29', 'Leap Day', 'February 29. It won’t come often.'], ['03-14', 'Pi Day', 'March 14. Polsby-Popper wouldn’t work without it.'],
  ['03-26', 'Gerry-mander Day', 'March 26. A Boston paper named the Gerry-mander that day in 1812, and in 1962 the Supreme Court decided Baker v. Carr.'], ['04-01', 'Census Day', 'April 1. The census counts people where they live that day.'], ['06-25', 'The Tenth State', 'June 25. Virginia ratified the Constitution that day in 1788.'], ['07-04', 'Independence Day', 'July 4. A Virginian wrote the Declaration.'],
  ['08-06', 'Voting Rights Day', 'August 6. President Johnson signed the Voting Rights Act that day in 1965.'], ['09-17', 'Constitution Day', 'September 17. It was signed that day in 1787, and it grew from the Virginia Plan.'], ['elect', 'Election Day', 'The Tuesday after the first Monday in November.'], ['12-15', 'Bill of Rights Day', 'December 15. Virginia’s vote put it into effect that day in 1791.'], ['12-25', 'Christmas Map', 'December 25.'],
].map(([on, name, text]) => ({ id: `on${on.replace('-', '')}`, name, text: `Play a challenge on ${text[0].toLowerCase() === 't' ? 't' + text.slice(1) : text}`, kind: 'day', on, levels: 1, at: () => +play.days.some(d => on === 'elect' ? d === vote(+d.slice(0, 4)) : d.slice(5) === on) }))
// Not listed anywhere until he stumbles on them
const odd = (id, name, text, at) => ({ id, name, text, kind: 'odd', levels: 1, hidden: true, at })
const HIDDEN = [
  odd('sal', 'The Salamander', 'Finished a map with a district so twisted that its Polsby-Popper score is under 0.02.', F(f => f.p.t.slice(1).some(x => x.polsby < .02))), odd('night', 'Night Shift', 'Earned a medal between midnight and four in the morning.', x => +!!(x?.m && x.fresh && new Date().getHours() < 4)), odd('holes', 'Doughnut Shop', 'Finished a map with three doughnut holes.', F(f => f.holes >= 3)),
  odd('allin', 'Unanimous', 'One party won every seat, in a state with five or more.', F(f => f.n >= 5 && (f.D === f.n || f.R === f.n))), odd('even', 'Dead Heat', 'Both parties tied in seats, with eight or more districts.', F(f => f.n >= 8 && f.D === f.R)), odd('undo', 'Second Thoughts', 'Undid fifty strokes in one attempt.', x => +((x?.now?.u ?? 0) >= 50)),
  odd('deja', 'Déjà Vu', 'Drew the real map from scratch. At least 97% of people landed in their real district.', x => +!!(x?.done && x.blank && x.same?.() >= .97)), odd('twin', 'Identical Twins', 'Drew two districts with exactly the same number of people.', F(f => f.n >= 3 && new Set(f.p.t.slice(1).map(x => x.pop)).size < f.n)), odd('hat', 'Hat Trick', 'Bronze, silver and gold within ten minutes.', x => +!!(x?.m >= 3 && x.now?.b !== undefined && x.now.t - x.now.b <= 600 && !x.now.x)),
  odd('hog', 'Whole Hog', 'Ten medals in one day.', () => +(Object.values(play.c).filter(c => Object.values(c.d ?? {}).includes(today())).length >= 10)), odd('sic', 'Sic Semper', 'Gold in all twelve of Virginia’s challenges.', () => +(inState('VA', 3) === 12)), odd('peak', 'Top of Virginia', 'Found the highest ground in the state, on Mount Rogers.', x => +(x?.type === 'peak')), odd('plat', 'The Secret Rank', 'Earned a platinum. There’s one hiding in every challenge.', () => +(medals(4) > 0)),
]
// What can set off an achievement someone writes for him
export const WHEN = [['medal1', 'his first medal'], ['gold1', 'his first gold'], ['plat1', 'his first platinum'], ['va12', 'a medal in all 12 Virginia challenges'], ['pack', 'a medal in every challenge of a pack'], ['st10', 'medals in 10 states'], ['m50', '50 medals'], ['both', 'gold in Blue Brush and Red Brush in one state'], ['night', 'playing after midnight'], ['daily7', '7 daily challenges'], ['fly', 'flying over Virginia'], ['date', 'opening WarPig on or after a date']]
const FIRED = {
  medal1: () => medals() > 0, gold1: () => medals(3) > 0, plat1: () => medals(4) > 0, va12: () => inState('VA') === 12, pack: () => PACKS.some(p => inPack(p) === p.list.length), st10: () => ALL.filter(s => inState(s)).length >= 10, m50: () => medals() >= 50, both: () => SKILLS.find(b => b.id === 'both').at() > 0,
  night: x => (x?.type === 'stroke' || x?.type === 'medal') && new Date().getHours() < 4, daily7: () => Object.keys(play.daily).length >= 7, fly: x => x?.type === 'fly',
}
export const GROUPS = [['Collections', SETS], ['Skill', SKILLS], ['Career', LIFE], ['Calendar', DAYS], ['Hidden', HIDDEN]]
export const level = b => play.b[b.id]?.l ?? 0
// Looks for anything newly earned. x says what just happened, when that matters.
export function check(x, quiet) {
  const fresh = []
  for (const [, l] of GROUPS) for (const b of l) { const have = level(b); if (have >= b.levels) continue; const k = b.at(x); if (k > have) { play.b[b.id] = { l: b.levels === 1 ? 1 : k, d: today() }; fresh.push([b, k]) } }
  for (const s of play.secret) if (!s.d && (s.w.startsWith('date:') ? today() >= s.w.slice(5) : FIRED[s.w]?.(x))) { s.d = today(); fresh.push([{ name: s.t, text: s.m, kind: 'heart' }, 3, true]) }
  if (fresh.length) { keepPlay(); if (!quiet) for (const [b, k, mine] of fresh) cheer({ icon: badgeSVG(b, metal(b, k), 60), small: mine ? 'A secret, just for you' : b.hidden ? 'You found a hidden achievement' : 'Achievement', title: b.name, text: mine ? b.text : b.levels > 1 ? ['', 'Bronze', 'Silver', 'Gold', 'Platinum'][k] : b.text, long: mine }) }
  return fresh
}
export const metal = (b, k) => b.levels === 1 || b.kind === 'heart' ? (k ? 3 : 0) : k
export const tile = (b, k = level(b)) => {
  const lost = b.hidden && !k, n = b.next?.(k), secret = k >= 3 && b.levels === 4 && !platinum()
  return `<div class="bdg ${k ? 'on' : ''}">${badgeSVG(lost ? { unknown: true } : b, lost ? 0 : metal(b, k))}<div><b>${lost ? 'Not found yet' : esc(b.name)}</b>${lost ? '' : `<small>${esc(b.text)}</small>`}${!lost && n && !secret && !(k === 3 && b.levels === 4 && !platinum()) ? `<span class="pro"><i style="width:${Math.min(100, n[0] / n[1] * 100)}%"></i></span><small class="dim">${esc(n[2])}${b.kind === 'set' || b.kind === 'skill' ? `: ${n[0]} of ${n[1]}` : ''}</small>${n[3] ? `<small class="abb">${n[3]}</small>` : ''}` : k && play.b[b.id]?.d ? `<small class="dim">Earned ${new Date(play.b[b.id].d + 'T12:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</small>` : ''}</div></div>`
}
export const platinum = () => medals(4) > 0   // nothing mentions the fourth rank until he has earned one
