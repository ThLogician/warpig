// The campaign: which states are open, which are won, what each is worth, and what comes next. No screen code in here.
import { STATES, play } from './model.js'
import { STANDARD, PACKS } from './course.js'
import { TWISTS } from './twists.js'
export const ALL = Object.keys(STATES), EVERY = [...PACKS, ...TWISTS], WIN = 4   // pieces that win a state
export const NEAR = Object.fromEntries('AL:FL GA MS TN,AK:WA,AZ:CA CO NM NV UT,AR:LA MO MS OK TN TX,CA:AZ HI NV OR,CO:AZ KS NE NM OK UT WY,CT:MA NY RI,DE:MD NJ PA,FL:AL GA,GA:AL FL NC SC TN,HI:CA,ID:MT NV OR UT WA WY,IL:IA IN KY MO WI,IN:IL KY MI OH,IA:IL MN MO NE SD WI,KS:CO MO NE OK,KY:IL IN MO OH TN VA WV,LA:AR MS TX,ME:NH,MD:DE PA VA WV,MA:CT NH NY RI VT,MI:IN OH WI,MN:IA ND SD WI,MS:AL AR LA TN,MO:AR IA IL KS KY NE OK TN,MT:ID ND SD WY,NE:CO IA KS MO SD WY,NV:AZ CA ID OR UT,NH:MA ME VT,NJ:DE NY PA,NM:AZ CO OK TX UT,NY:CT MA NJ PA VT,NC:GA SC TN VA,ND:MN MT SD,OH:IN KY MI PA WV,OK:AR CO KS MO NM TX,OR:CA ID NV WA,PA:DE MD NJ NY OH WV,RI:CT MA,SC:GA NC,SD:IA MN MT ND NE WY,TN:AL AR GA KY MO MS NC VA,TX:AR LA NM OK,UT:AZ CO ID NM NV WY,VT:MA NH NY,VA:KY MD NC TN WV,WA:AK ID OR,WV:KY MD OH PA VA,WI:IA IL MI MN,WY:CO ID MT NE SD UT'.split(',').map(s => [s.slice(0, 2), s.slice(3).split(' ')]))
// Electoral votes for 2024 and 2028. Maine and Nebraska split theirs by district, so here they come in parts too
export const VOTES = Object.fromEntries('AL9 AK3 AZ11 AR6 CA54 CO10 CT7 DE3 FL30 GA16 HI4 ID4 IL19 IN11 IA6 KS6 KY8 LA8 ME4 MD10 MA11 MI15 MN10 MS6 MO10 MT4 NE5 NV6 NH4 NJ14 NM5 NY28 NC16 ND3 OH17 OK7 OR8 PA19 RI4 SC9 SD3 TN11 TX40 UT6 VT3 VA13 WA12 WV4 WI10 WY3'.split(' ').map(s => [s.slice(0, 2), +s.slice(2)])), PARTS = { ME: [4, 4, 8, 12], NE: [4, 4, 7, 10, 12] }
const medal = k => play.c[k]?.m ?? 0, sum = l => l.reduce((a, b) => a + b, 0)
export const pieces = st => STANDARD.map(d => medal(`${st}.${d.id}`)), count = (st, m = 1) => pieces(st).filter(x => x >= m).length, metal = st => Math.min(...pieces(st))   // 0 until every piece is in
export const won = st => count(st) >= WIN, worth = (st, n = count(st)) => PARTS[st] ? PARTS[st].filter(x => n >= x).length : n >= WIN ? VOTES[st] : 0
export const carried = () => ALL.filter(won), whole = (m = 1) => ALL.filter(s => metal(s) >= m), capital = () => won('VA') && won('MD')   // the District of Columbia's three come with both its neighbors
export const votes = () => sum(ALL.map(s => worth(s))) + (capital() ? 3 : 0)
// A challenge stays open once he has touched it, however he got there
const touched = k => !!(medal(k) || play.now[k]?.s)
export const reached = st => st === 'VA' || !!play.open?.includes(st) || NEAR[st].some(won) || STANDARD.some(d => touched(`${st}.${d.id}`))
export const passes = () => 1 + Math.floor(carried().length / 5) - (play.open?.length ?? 0)
export const fly = st => { if (passes() < 1 || reached(st) || !STATES[st]) return false; (play.open ??= []).push(st); return true }
// Three challenges are open at first, and each medal opens the next
export const HEAD = 3, line = (keys, open) => { const n = HEAD + keys.filter(k => medal(k)).length; return keys.map((k, i) => touched(k) || open && i < n) }
export const inState = st => line(STANDARD.map(d => `${st}.${d.id}`), reached(st))
// Packs open as the votes come in
export const PACK_AT = { od: 13, ud: 30, hr: 45, cl: 60, dt: 80, pm: 100, nn: 120, th: 140, dw: 165, gi: 185, sg: 210, sb: 235, lo: 255, lc: 285 }
export const packOpen = p => votes() >= (PACK_AT[p.id] ?? 0) || p.list.some(d => touched(`${p.id}.${d.id}`)), inPack = p => line(p.list.map(d => `${p.id}.${d.id}`), packOpen(p)), packCount = (p, m = 1) => p.list.filter(d => medal(`${p.id}.${d.id}`) >= m).length
export const ribbon = p => Math.min(...p.list.map(d => medal(`${p.id}.${d.id}`))), ribbons = (m = 1) => EVERY.filter(p => ribbon(p) >= m).length
// Is this one still locked? Says why, or nothing
export function shut(key) {
  const [a, b] = key.split('.'), few = n => `${n} more ${n === 1 ? 'medal' : 'medals'}`
  if (STATES[a]) { const i = STANDARD.findIndex(d => d.id === b); if (inState(a)[i]) return ''; return reached(a) ? `Opens after ${few(i + 1 - HEAD - count(a))} in ${STATES[a]}` : `Win a state next to ${STATES[a]} to open it` }
  const p = EVERY.find(x => x.id === a), i = p?.list.findIndex(d => d.id === b); if (!p || inPack(p)[i]) return ''; return packOpen(p) ? `Opens after ${few(i + 1 - HEAD - packCount(p))} in this pack` : `Opens at ${PACK_AT[a]} electoral votes`
}
// Every president's electoral votes, for something to measure against. The first four had a different kind of election, so only the winners' totals are kept
export const WINNERS = 'George Washington 1789 69,John Adams 1796 71,Thomas Jefferson 1800 73,John Quincy Adams 1824 84,James Madison 1808 122,George Washington 1792 132,Thomas Jefferson 1804 162,Zachary Taylor 1848 163,Martin Van Buren 1836 170,James Buchanan 1856 174,Andrew Jackson 1828 178,Abraham Lincoln 1860 180,James Monroe 1816 183,Rutherford B. Hayes 1876 185,Ulysses S. Grant 1868 214,Grover Cleveland 1884 219,James Monroe 1820 231,Benjamin Harrison 1888 233,William Henry Harrison 1840 234,Franklin Pierce 1852 254,William McKinley 1896 271,Woodrow Wilson 1916 277,Jimmy Carter 1976 297,Richard Nixon 1968 301,John F. Kennedy 1960 303,Donald Trump 2016 304,Joe Biden 2020 306,Donald Trump 2024 312,William Howard Taft 1908 321,Barack Obama 2012 332,Theodore Roosevelt 1904 336,Barack Obama 2008 365,Bill Clinton 1992 370,Bill Clinton 1996 379,Calvin Coolidge 1924 382,Warren G. Harding 1920 404,George H. W. Bush 1988 426,Woodrow Wilson 1912 435,Dwight D. Eisenhower 1952 442,Herbert Hoover 1928 444,Dwight D. Eisenhower 1956 457,Franklin D. Roosevelt 1932 472,Lyndon B. Johnson 1964 486,Ronald Reagan 1980 489,Richard Nixon 1972 520,Franklin D. Roosevelt 1936 523,Ronald Reagan 1984 525'.split(',').map(s => { const m = /^(.+) (\d{4}) (\d+)$/.exec(s); return { who: m[1], y: +m[2], n: +m[3] } })
export const passed = (v = votes()) => WINNERS.findLast(w => v > w.n)
