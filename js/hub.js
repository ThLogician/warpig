// Votes from 2022 on came from the Redistricting Data Hub. Its terms say that whoever uses them agrees to those terms first, and that every map and study made with them names it.
import { S, keep } from './model.js'
import { dialog, say } from './ui.js'
import { newer } from './plan.js'
import { PROMISE } from './lock.js'
export const CREDIT = { map: 'This map was created using data from the Redistricting Data Hub.', study: 'This analysis was conducted using data from the Redistricting Data Hub.', data: 'This data was generated using data from the Redistricting Data Hub.' }
const TERMS = 'https://redistrictingdatahub.org/terms-and-conditions/'
const agree = () => new Promise(done => {
  let yes = false; const d = dialog(`<h2>Votes from 2022 to 2024</h2><p>President, Senate, governor and more, precinct by precinct. They come from the Redistricting Data Hub, which asks everyone who uses them to agree to its terms.</p><ul><li>They\u2019re for personal, noncommercial and nonpartisan use.</li><li>They aren\u2019t for gerrymandering, so WarPig\u2019s challenges keep to votes from before 2022.</li><li>Anything you share that\u2019s made with them has to credit the Data Hub. WarPig adds that line for you.</li></ul><p><a href="${TERMS}" target="_blank" rel="noopener">Read the full terms</a></p><p class="vow">${PROMISE}</p><div class="row"><button class="go1" id="ok">I Agree</button><button data-x>Not Now</button></div>`)
  d.querySelector('#ok').onclick = () => { yes = true; d.close() }; d.addEventListener('close', () => done(yes), { once: true })
})
// Opens the newer votes for a state, asking first if nobody on this computer has agreed yet. Gives the vote to show, or nothing.
export async function unlock(L) {
  if (!S.set.hub) { if (!await agree()) return null; S.set.hub = 1; keep() }
  try { await newer(L) } catch { say('The newer votes need the internet the first time'); return null }
  return ['24_PRES', '24_SEN', '22_GOV', '22_SEN'].find(k => L.u.votes[k]) ?? null
}
export const ROW = '2022 to 2024 votes\u2026'
