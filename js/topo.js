// A background worker. Turns height tiles into contour lines and ridgelines, and answers "how high is it here?"
const FT = 3.28084, N = 512, kept = new Map()
async function heights(url) {   // feet, one number per pixel
  const r = await fetch(url); if (r.status === 404) return new Float32Array(N * N); if (!r.ok) throw Error('no terrain')
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), x = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close()
  const d = x.getImageData(0, 0, N, N).data, h = new Float32Array(N * N); for (let i = 0, j = 0; i < h.length; i++, j += 4) h[i] = (d[j] * 256 + d[j + 1] + d[j + 2] / 256 - 32768) * FT
  return h
}
const tile = url => { let p = kept.get(url); if (!p) { p = heights(url); p.catch(() => kept.delete(url)); kept.set(url, p); if (kept.size > 24) kept.delete(kept.keys().next().value) } return p }
function blur(h, r) {   // three quick passes come close to a true Gaussian
  let a = h, b = new Float32Array(h.length); const w = 1 / (2 * r + 1)
  for (let n = 0; n < 6; n++) {
    const down = n % 2, step = down ? N : 1, line = down ? 1 : N; if (n === 1) a = Float32Array.from(a)
    for (let l = 0; l < N; l++) { const o = l * line, at = i => a[o + (i < 0 ? 0 : i >= N ? N - 1 : i) * step]; let s = 0; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < N; i++) { b[o + i * step] = s * w; s += at(i + r + 1) - at(i - r) } }
    const t = a === h ? new Float32Array(h.length) : a; a = b; b = t
  }
  return a
}
function draw(h, { z, y, gap, contours, ridges }) {
  const px = new Uint8ClampedArray(N * N * 4), put = (i, r, g, b, a) => { const j = i * 4, o = px[j + 3] / 255, n = a + o * (1 - a); if (n <= 0) return; px[j] = (r * a + px[j] * o * (1 - a)) / n; px[j + 1] = (g * a + px[j + 1] * o * (1 - a)) / n; px[j + 2] = (b * a + px[j + 2] * o * (1 - a)) / n; px[j + 3] = n * 255 }
  const X = i => i < 0 ? 0 : i > N - 1 ? N - 1 : i
  if (contours) for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
    const i = v * N + u, e = h[i], u0 = X(u - 1), u1 = X(u + 1), v0 = X(v - 1), v1 = X(v + 1), gx = (h[v * N + u1] - h[v * N + u0]) / (u1 - u0), gy = (h[v1 * N + u] - h[v0 * N + u]) / (v1 - v0), g = Math.hypot(gx, gy)
    if (g < gap * .004 + .08 || e < 3) continue
    const k = Math.round(e / gap), far = Math.abs(e - k * gap) / g, main = k % 5 === 0, a = Math.min(1, (main ? 1.25 : .85) - far) * Math.min(1, Math.max(main ? .25 : 0, gap / g / 3.2 - .55)); if (a > 0) put(i, 66, 34, 10, a * (main ? .95 : .72))
  }
  if (ridges) {
    const m = 156543.034 / 2 ** z / 2 * Math.cos(Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / 2 ** z)))), s = blur(h, Math.max(1, Math.round(200 / m))), wide = blur(h, Math.min(60, Math.max(3, Math.round(1500 / m)))), T = .00075 * m * m
    for (let v = 1; v < N - 1; v++) for (let u = 1; u < N - 1; u++) {
      const i = v * N + u, up = s[i] - wide[i]; if (up < 70) continue
      const xx = s[i + 1] - 2 * s[i] + s[i - 1], yy = s[i + N] - 2 * s[i] + s[i - N], xy = (s[i + N + 1] - s[i + N - 1] - s[i - N + 1] + s[i - N - 1]) / 4, d = Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy), l = (xx + yy) / 2 - d; if (l > -T) continue
      let nx = xy, ny = l - xx; if (Math.abs(nx) + Math.abs(ny) < 1e-9) { nx = xx < yy ? 1 : 0; ny = 1 - nx } const q = Math.hypot(nx, ny), t = ((s[i + 1] - s[i - 1]) / 2 * nx + (s[i + N] - s[i - N]) / 2 * ny) / q / l, a = Math.min(1, 1.35 - Math.abs(t)) * Math.min(1, (up - 70) / 160 + .25) * Math.min(1, -l / T - .6); if (a > 0) put(i, 255, 226, 170, a * .95)
    }
  }
  const c = new OffscreenCanvas(N, N); c.getContext('2d').putImageData(new ImageData(px, N, N), 0, 0); return c.transferToImageBitmap()
}
onmessage = async ({ data: q }) => {
  try { const h = await tile(q.url); if (q.at) postMessage({ id: q.id, out: h[q.at[1] * N + q.at[0]] }); else { const b = draw(h, q); postMessage({ id: q.id, out: b }, [b]) } } catch (e) { postMessage({ id: q.id, bad: String(e.message ?? e) }) }
}
