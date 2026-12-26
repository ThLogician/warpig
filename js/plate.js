// Lays metal over a puzzle: the campaign map and each state's twelve pieces. Shapes go in as flat colors, and the graphics chip works out how far each point is from an edge, tilts it, and lights it like the medals.
import { RAMP, POLISH, FROST } from './mint.js'
const H = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
`, FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 0., 1.); }`
// The picture's colors stand for numbers: red the plate, green the piece, and blue a check on the two. Where colors mixed along a line the check fails, and the point takes the number most of its neighbors have
const CLEAN = `${H}uniform sampler2D uPic, uArt; out uvec4 o;
uvec2 at(ivec2 q) { vec4 t = texelFetch(uPic, clamp(q, ivec2(0), textureSize(uPic, 0) - 1), 0); if (t.a < .5) return uvec2(0); uvec2 n = uvec2(uint(t.r * 51. + .5), uint(t.g * 12.75 + .5)); return abs(int(t.b * 255. + .5) - int((n.x * 37u + n.y * 91u) & 255u)) > 1 ? uvec2(99) : n; }
void main() { ivec2 q = ivec2(gl_FragCoord.xy); uvec2 c = at(q), v[8]; int n = 0; for (int i = 0; i < 8; i++) { int k = i < 4 ? i : i + 1; v[i] = at(q + ivec2(k % 3 - 1, k / 3 - 1)); if (v[i] == c) n++; }
  if (n < 3 || c.x == 99u) { int m = 0; c = uvec2(0); for (int i = 0; i < 8; i++) { if (v[i].x == 99u) continue; int t = 0; for (int j = 0; j < 8; j++) if (v[i] == v[j]) t++; if (t > m) { m = t; c = v[i]; } } } o = uvec4(c, texelFetch(uArt, q, 0).a > .5 ? 1u : 0u, 0u); }`
const SEED = `${H}uniform usampler2D uId; uniform int uOf; out uvec2 at;
uint id(ivec2 q) { uvec4 t = texelFetch(uId, clamp(q, ivec2(0), textureSize(uId, 0) - 1), 0); return uOf == 0 ? t.r : uOf == 1 ? t.r * 16u + t.g : t.b; }
void main() { ivec2 q = ivec2(gl_FragCoord.xy); uint c = id(q); at = c != id(q + ivec2(1, 0)) || c != id(q - ivec2(1, 0)) || c != id(q + ivec2(0, 1)) || c != id(q - ivec2(0, 1)) ? uvec2(q) : uvec2(65535); }`
const JUMP = `${H}uniform usampler2D uNear; uniform int uBy; out uvec2 at;
void main() { ivec2 q = ivec2(gl_FragCoord.xy), z = textureSize(uNear, 0); uvec2 b = uvec2(65535); float m = 1e12; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 p = q + ivec2(x, y) * uBy; if (p.x < 0 || p.y < 0 || p.x >= z.x || p.y >= z.y) continue; uvec2 v = texelFetch(uNear, p, 0).xy; if (v.x == 65535u) continue; vec2 d = vec2(v) - vec2(q); float l = dot(d, d); if (l < m) { m = l; b = v; } } at = b; }`
// uState holds one row for each plate and one spot for each piece: the metal, and whether it's in place. The first spot is the plate's own: 0 locked, 1 open, 2 won, 3 whole
const BAKE = `${H}uniform usampler2D uId, uS, uP, uE, uState; uniform float uR, uBig, uSeam, uDome; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float away(usampler2D s, vec2 p) { uvec2 v = texelFetch(s, clamp(ivec2(p), ivec2(0), textureSize(s, 0) - 1), 0).xy; return v.x == 65535u ? 999. : length(vec2(v) + .5 - p); }
vec3 near(usampler2D s, vec2 p, float w) { float S = 0., W = 0.; vec2 G = vec2(0); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { if (x * x + y * y > 5) continue; float l = min(away(s, p + vec2(x, y) * w), 60. * uR), v = exp(-float(x * x + y * y) * .28); S += l * v; W += v; G += vec2(x, y) * l * v; } return vec3(max(0., S / W - .42 * uR) / uR, dot(G, G) > 1e-5 ? normalize(G) : vec2(0)); }
void main() {
  vec2 p = gl_FragCoord.xy, n = vec2(0); uvec4 id = texelFetch(uId, ivec2(p), 0); vec3 s = near(uS, p, uR); float cav = 1., frost = 0., k = 0., on = 0.;
  if (id.r == 0u) { a = vec4(.5); b = vec4(0, clamp(s.x / 24., 0., 1.), 0, 0); return; }
  uint st = texelFetch(uState, ivec2(0, id.r), 0).r, m = texelFetch(uState, ivec2(id.g, id.r), 0).r; vec3 q = near(uP, p, uR); k = float(m & 7u); on = m > 0u ? 1. : 0.; bool whole = st == 3u;
  float A = hash(vec2(id.rg) * vec2(7.3, 3.1)) * 3.1416; vec2 w = p / uR, z = whole ? w : mat2(cos(A), -sin(A), sin(A), cos(A)) * w;
  float e1 = 1. - smoothstep(0., uBig, s.x), e2 = whole ? 0. : 1. - smoothstep(0., uSeam, q.x);
  if (on > .5) { n = -s.yz * e1 * .9 - q.yz * e2 * .85 * (1. - e1 * .6); n.y += (noise(vec2(z.x * .05, z.y * 2.2)) - .5) * .13; n.x += (noise(z * .035 + 9.) - .5) * .16; cav = .74 + .26 * smoothstep(0., uSeam * .8, whole ? s.x : min(q.x, s.x)); }
  else { n = s.yz * e1 * .5 + q.yz * e2 * .55; n += (vec2(noise(w * 1.4), noise(w * 1.4 + 31.)) - .5) * .12; frost = 1.; cav = (st == 0u ? .5 : .86) * (.62 + .38 * smoothstep(0., uSeam * 1.6, min(q.x, s.x))); if (st == 1u) cav *= .92 + .2 * smoothstep(.35, .5, abs(fract((w.x + w.y) / 9.) - .5)); }
  if (uDome > 0.) { vec3 e = near(uE, p, uR * .8); if (id.b == 1u) { float c = clamp(e.x / uDome, 0., 1.), t = sqrt(max(0., 1. - (1. - c) * (1. - c))); vec2 u = -e.yz * (1. - c) / max(.35, t); n = on > .5 ? mix(n, u * .95, 1. - .25 * c) : -u * .6; frost = on > .5 ? .75 : 1.; cav = on > .5 ? 1.04 : cav * .62; } else if (on > .5) cav *= .72 + .28 * smoothstep(0., 3., e.x); }
  n = clamp(n, -.985, .985) * .5 + .5; a = vec4(floor(n.x * 255.) / 255., fract(n.x * 255.), floor(n.y * 255.) / 255., fract(n.y * 255.)); b = vec4(k / 8., clamp(cav * .5, 0., 1.), frost, clamp(s.x / 24., 0., 1.));
}`
const LIGHT = `${H}uniform usampler2D uId, uState; uniform sampler2D uA, uB, uTable, uRamp; uniform vec2 uSize, uSun, uAt; uniform float uR, uTime, uSweep, uEdge; uniform int uOver, uOverP, uNew; uniform vec3 uGlow; out vec4 ink;
float table(vec2 v, float soft) { v = clamp(v * .5 + .5, .002, .998); return texture(uTable, vec2((v.x + soft) * .5, v.y))[0]; }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); uvec4 id = texelFetch(uId, q, 0); vec4 b = texelFetch(uB, q, 0); vec2 p = gl_FragCoord.xy / uSize;
  if (id.r == 0u) { vec2 o = gl_FragCoord.xy + vec2(-2.5, 4.) * uR; vec4 t = texelFetch(uB, clamp(ivec2(o), ivec2(0), ivec2(uSize) - 1), 0); bool in1 = texelFetch(uId, clamp(ivec2(o), ivec2(0), ivec2(uSize) - 1), 0).r > 0u; float d = in1 ? 0. : t.g * 24.; ink = vec4(0, 0, 0, .55 * exp(-d / 4.5)); return; }
  vec4 a = texelFetch(uA, q, 0); vec2 n = (vec2(a.r + a.g / 255., a.b + a.a / 255.)) * 2. - 1.; int st = int(texelFetch(uState, ivec2(0, id.r), 0).r), k = int(b.r * 8. + .5); float ds = b.a * 24.;
  vec2 u = vec2(n.x, -n.y) + uSun * .35 + vec2(p.x - .5, .5 - p.y) * vec2(.5, .36); float l = table(u, 1.) * b.b + table(u, 0.) * (1. - b.b); l *= b.g * 2.; if (k > 0) l = l * 1.16 + .05;
  bool here = uOver == int(id.r) && (uOverP == 0 || uOverP == int(id.g)); if (here) l += k > 0 ? .07 : .12;
  float band = (p.x + (1. - p.y) * .55) - uSweep; if (k > 0) l += .42 * exp(-band * band * 260.) * (.4 + l);
  if (uNew > 0 && uNew == int(id.r) * 16 + int(id.g)) l += .22 * (.5 + .5 * sin(uTime * 5.));
  vec3 c = texture(uRamp, vec2(clamp(l, .002, .998), (float(k) + .5) / 6.)).rgb;
  if (uEdge > 0. && (st == 1 || here)) { float g = here ? 1. : .62 + .2 * sin(uTime * 1.7 + float(id.r)); c = mix(c, uGlow, g * smoothstep(uEdge + .7, uEdge - .4, ds)); c += uGlow * .16 * g * exp(-ds / 7.); }
  if (st == 2 && uEdge > 0.) c = mix(c, vec3(1., .96, .88), .75 * smoothstep(uEdge * .8 + .5, uEdge * .8 - .4, ds));
  ink = vec4(c, 1.);
}`
// The color that stands for piece i of plate j, both counted from 1
export const tint = (j, i) => `rgb(${j * 5},${i * 20},${(j * 37 + i * 91) & 255})`
// One canvas of metal. size(w, h, ratio), then lay(pic, art, state) when shapes or medals change, then light(…) as often as wanted
export function press(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) return null
  const make = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }, P = f => { const p = gl.createProgram(), b = make(gl.FRAGMENT_SHADER, f); gl.attachShader(p, make(gl.VERTEX_SHADER, FULL)); gl.attachShader(p, b); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => at[n] ??= gl.getUniformLocation(p, n) } }
  const clean = P(CLEAN), seed = P(SEED), jump = P(JUMP), bake = P(BAKE), lit = P(LIGHT), fb = gl.createFramebuffer(), vao = gl.createVertexArray(), T = {}; let w = 0, h = 0, R = 1
  const tex = (n, i, f, t, a, b, data = null, soft) => { T[n] ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T[n]); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, i, a, b, 0, f, t, data); const m = soft ? gl.LINEAR : gl.NEAREST; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, m], [gl.TEXTURE_MAG_FILTER, m], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v) }
  const use = (p, l) => { gl.useProgram(p.p); l.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[t]); gl.uniform1i(p.u(n), i) }) }, draw = (...to) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to[0] ? fb : null); if (to[0]) { for (let i = 0; i < 2; i++) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, to[i] ? T[to[i]] : null, 0); gl.drawBuffers(to.map((_, i) => gl.COLOR_ATTACHMENT0 + i)) } gl.viewport(0, 0, w, h); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  { const t = new Uint8Array(512 * 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { t[y * 512 + x] = Math.max(0, Math.min(1, POLISH[y * 256 + x])) * 255; t[y * 512 + 256 + x] = Math.max(0, Math.min(1, FROST[y * 256 + x])) * 255 } tex('table', gl.R8, gl.RED, gl.UNSIGNED_BYTE, 512, 256, t, true); const r = new Uint8Array(256 * 6 * 3); RAMP.forEach((a, i) => r.set(a, i * 768)); tex('ramp', gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, 256, 6, r, true) }
  const flood = (of, name) => { use(seed, [['uId', 'id']]); gl.uniform1i(seed.u('uOf'), of); draw('a'); let from = 'a'; for (const by of [32, 16, 8, 4, 2, 1]) { const to = by === 1 ? name : from === 'a' ? 'b' : 'a'; use(jump, [['uNear', from]]); gl.uniform1i(jump.u('uBy'), by); draw(to); from = to } }
  let shown = {}
  return {
    size(a, b, ratio) { if (a === w && b === h && R === ratio) return; w = a; h = b; R = ratio; canvas.width = a; canvas.height = b; tex('id', gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, a, b); for (const n of ['a', 'b', 's', 'p', 'e']) tex(n, gl.RG16UI, gl.RG_INTEGER, gl.UNSIGNED_SHORT, a, b); for (const n of ['A', 'B']) tex(n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, a, b) },
    // pic: a canvas in flat colors. art: a canvas of pictures to raise. state: 16 numbers for each plate, from plate 0. big, seam: how wide the edges are rounded. dome: how far a picture rounds over, or 0 for none
    lay(pic, art, state, { big = 6, seam = 3, dome = 0 } = {}) {
      gl.disable(gl.BLEND); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); for (const [n, c] of [['pic', pic], ['art', art]]) if (c) { T[n] ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T[n]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE) } gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      if (pic) { use(clean, [['uPic', 'pic'], ['uArt', 'art']]); draw('id'); flood(0, 's'); flood(1, 'p'); if (dome) flood(2, 'e') }
      if (state) tex('state', gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, 16, state.length / 16, state)
      use(bake, [['uId', 'id'], ['uS', 's'], ['uP', 'p'], ['uE', 'e'], ['uState', 'state']]); gl.uniform1f(bake.u('uR'), R); gl.uniform1f(bake.u('uBig'), big); gl.uniform1f(bake.u('uSeam'), seam); gl.uniform1f(bake.u('uDome'), dome); draw('A', 'B')
    },
    // sun: which way the light leans. over: the plate, and over2 the piece, under the pointer. sweep: where a glint is, from 0 to 1.6. fresh: [plate, piece] just won
    light(o = {}) { shown = { ...shown, ...o }; const { sun = [0, 0], over = 0, over2 = 0, sweep = -1, time = 0, fresh, edge = 1.6, glow = [.93, .67, .4] } = shown; use(lit, [['uId', 'id'], ['uState', 'state'], ['uA', 'A'], ['uB', 'B'], ['uTable', 'table'], ['uRamp', 'ramp']]); gl.uniform2f(lit.u('uSize'), w, h); gl.uniform2f(lit.u('uSun'), ...sun); gl.uniform1f(lit.u('uR'), R); gl.uniform1f(lit.u('uTime'), time); gl.uniform1f(lit.u('uSweep'), sweep); gl.uniform1f(lit.u('uEdge'), edge); gl.uniform1i(lit.u('uOver'), over); gl.uniform1i(lit.u('uOverP'), over2); gl.uniform1i(lit.u('uNew'), fresh ? fresh[0] * 16 + fresh[1] : 0); gl.uniform3f(lit.u('uGlow'), ...glow); draw() },
    lost: () => gl.isContextLost(), drop: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
