// Votes from 2022 on are stored locked, so nobody gets them from WarPig without agreeing to their owner's terms first. The words he agrees to are the key
export const PROMISE = 'I agree to the Redistricting Data Hub\u2019s terms. My use is personal, noncommercial and nonpartisan, it isn\u2019t for gerrymandering, and I\u2019ll credit the Data Hub in anything I share.'
export async function unseal(box) {
  const b = Uint8Array.from(atob(box), c => c.charCodeAt(0)), key = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(PROMISE)), 'AES-GCM', false, ['decrypt'])
  return JSON.parse(await new Response(new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text())
}
