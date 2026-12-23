// Opens WarPig's map packs. Shapes, people and block numbers are squeezed with an adaptive range coder,
// and every border is stored once: a face either points at a border its neighbor already brought, or brings a new one.
const N = 68500, NUM = 192, RINGS = 0, KIND = 200, REFI = 600, REFN = 800, CLOSE = 1000, COUNT = 1010, SX = 1500, SY = 1700, EXT = 1900, EXTN = 1910, SGN = 2200, DX = 2400, DY = 22000, LO = 44000
let start   // the odds each file begins with, learned from the whole country
export const prime = bytes => { start = new Uint16Array(N); for (let i = 0; i < N; i++) start[i] = bytes[i] * 257 }
export function open(buf, blocks) {
  const A = start.slice(), B = start.slice(); let at = 0, range = 0xFFFFFFFF, code = 0; for (let i = 0; i < 4; i++) code = code * 256 + buf[at++]
  const bit = c => {
    const a = A[c], b = B[c]; let q = (a + b) >>> 5; if (q < 1) q = 1; else if (q > 4095) q = 4095; const cut = (range >>> 12) * q; let r
    if (code < cut) { range = cut; A[c] = a + (65535 - a >> 4); B[c] = b + (65535 - b >> 7); r = 0 } else { code -= cut; range -= cut; A[c] = a - (a >> 4); B[c] = b - (b >> 7); r = 1 }
    while (range < 16777216) { range *= 256; code = code * 256 + buf[at++] } return r
  }
  const raw = n => { let v = 0; while (n-- > 0) { range = range >>> 1; let b = 0; if (code >= range) { code -= range; b = 1 } v = v * 2 + b; while (range < 16777216) { range *= 256; code = code * 256 + buf[at++] } } return v }
  const num = c => {
    let m = 1; while (m < 32) m = m * 2 + bit(c + m); const n = m - 32; if (n < 2) return n
    let v = 2 + bit(c + 32 + n); if (n > 2) { v = v * 2 + bit(c + 64 + n * 2 + (v & 1)); if (n > 3) v = v * 2 ** (n - 3) + raw(n - 3) } return v
  }
  const zag = v => v % 2 ? -(v + 1) / 2 : v / 2, len = v => 32 - Math.clz32(v), out = {}
  if (blocks === 'ids') { const n = raw(24), tract = new Int32Array(n), block = new Int16Array(n); for (let b = 0, bl = 0; b < n; b++) { if (bit(LO)) { tract[b] = num(LO + 1); bl = num(LO + 200) } else { tract[b] = tract[b - 1]; bl += zag(num(LO + 400)) + 1 } block[b] = bl } return { n, tract, block } }
  if (blocks) {
    const n = out.count = raw(24), tract = out.tract = new Int32Array(n), block = out.block = new Int16Array(n), place = out.place = new Uint16Array(n), water = out.water = new Uint8Array(n), p = out.people = new Int32Array(n * 14)
    let bl = 0, pl = 0, wa = 0
    for (let b = 0; b < n; b++) {
      if (bit(LO)) { tract[b] = num(LO + 1); bl = num(LO + 200) } else { tract[b] = tract[b - 1]; bl += zag(num(LO + 400)) + 1 } block[b] = bl
      water[b] = wa = bit(LO + 600 + wa); if (bit(LO + 604)) pl = num(LO + 610); place[b] = pl
    }
    const seen = new Float64Array(7); let sum = 0, empty = 0
    const less = (c, f, v) => bit(f) ? v + num(c) + 1 : v - num(c)
    for (let b = 0, k = 0; b < n; b++, k += 14) {
      empty = bit(LO + 900 + empty + 2 * water[b]); if (empty) continue
      const t = p[k] = num(LO + 1000); p[k + 7] = less(LO + 1200 + NUM * Math.min(9, len(t)), LO + 910, t)
      for (let g = 1; g < 7; g++) { const e = sum ? Math.floor(seen[g] * t * 2 / sum) : 0, v = p[k + g] = num(LO + 3200 + NUM * (10 * (g - 1) + Math.min(9, len(e)))); p[k + 7 + g] = less(LO + 15000 + NUM * (8 * (g - 1) + Math.min(7, len(v))), LO + 911 + (v ? 0 : 1), v) }
      for (let g = 1; g < 7; g++) seen[g] += p[k + g]; sum += t; if (sum > 2000) { sum = Math.floor(sum / 2); for (let g = 1; g < 7; g++) seen[g] = Math.floor(seen[g] / 2) }
    }
  }
  let sx = raw(16) * 65536 + raw(16) - 18000000, sy = raw(16) * 65536 + raw(16) - 9000000
  const nF = out.n = raw(24), nA = raw(24), nP = raw(14) * 16384 + raw(14), nR = raw(24), nQ = raw(24)
  const off = out.off = new Int32Array(nA + 1), X = out.x = new Int32Array(nP), Y = out.y = new Int32Array(nP), right = out.right = new Int32Array(nA), left = out.left = new Int32Array(nA).fill(-1)
  const face = out.face = new Int32Array(nF + 1), ring = out.ring = new Int32Array(nR + 1), ref = out.ref = new Int32Array(nQ)
  let size = 16; while (size < nA * 2 + 16) size *= 2; const kx = new Int32Array(size), ky = new Int32Array(size), used = new Uint8Array(size), head = new Int32Array(size), next = new Int32Array(nA), openTo = new Uint8Array(nA)
  const slot = (x, y) => { let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0; h = (h ^ h >>> 15) & size - 1; while (used[h] && (kx[h] !== x || ky[h] !== y)) h = h + 1 & size - 1; if (!used[h]) { used[h] = 1; kx[h] = x; ky[h] = y; head[h] = -1 } return h }
  let made = 0, np = 0, nr = 0, nq = 0
  const claim = (a, f) => { openTo[a] = 0; left[a] = f; const e = off[a + 1] - 1, h = slot(X[e], Y[e]); let w = head[h]; if (w === a) head[h] = next[a]; else { while (next[w] !== a) w = next[w]; next[w] = next[a] } }
  for (let f = 0; f < nF; f++) {
    face[f] = nr
    for (let live = num(RINGS); live > 0; live--) {
      ring[nr++] = nq; let q = 0, bx, by, x, y, known = bit(KIND), a
      if (known) { let rank = num(REFI); a = made - 1; for (;;) { if (openTo[a]) { if (!rank) break; rank-- } a-- } const e = off[a + 1] - 1; bx = X[e]; by = Y[e] } else { bx = sx + zag(num(SX)); by = sy + zag(num(SY)) }
      sx = x = bx; sy = y = by
      for (;; q++) {
        if (q) { if (x === bx && y === by && bit(CLOSE)) break; known = bit(KIND + 1 + (q > 1 ? 1 : 0)); if (known) { a = head[slot(x, y)]; for (let z = 0; next[a] >= 0; z++) { if (bit(REFN + (z > 6 ? 6 : z))) break; a = next[a] } } }
        if (known) { claim(a, f); ref[nq++] = ~a; x = X[off[a]]; y = Y[off[a]] } else {
          a = made++; const m = num(COUNT + NUM * (q ? 1 : 0)) + 1; off[a] = np; X[np] = x; Y[np++] = y; let px = 0, py = 0, p1 = 0, p2 = 0
          for (let j = 1; j <= m; j++) {
            const one = j === 1, dx = num(DX + NUM * (one ? 100 : px * 10 + py)), s1 = dx ? bit(SGN + (one ? 0 : 1 + px * 2 + p1)) : 0, l1 = len(dx), k = l1 > 9 ? 9 : l1, dy = num(DY + NUM * (one ? 100 + k : k * 10 + py)), s2 = dy ? bit(SGN + 40 + (one ? 0 : 1 + py * 2 + p2)) : 0, l2 = len(dy)
            X[np] = x += s1 ? -dx : dx; Y[np++] = y += s2 ? -dy : dy; px = k; py = l2 > 9 ? 9 : l2; p1 = s1; p2 = s2
          }
          off[a + 1] = np; right[a] = f; openTo[a] = 1; const h = slot(x, y); next[a] = head[h]; head[h] = a; ref[nq++] = a
        }
      }
    }
  }
  face[nF] = nr; ring[nr] = nq
  if (blocks) for (let a = 0, was = 0; a < made; a++) if (openTo[a] && !bit(EXT)) { was += zag(num(EXTN)); left[a] = -2 - was }   // -1 is outside the state. Lower numbers point at a block in another file
  return out
}
// signed area of each face, in square steps of the grid
export function areas(t) { const o = new Float64Array(t.n), { off, x, y, right, left } = t; for (let a = 0; a < right.length; a++) { let s = 0; for (let i = off[a], e = off[a + 1] - 1; i < e; i++) s += x[i] * y[i + 1] - x[i + 1] * y[i]; o[right[a]] -= s / 2; if (left[a] >= 0) o[left[a]] += s / 2 } return o }
