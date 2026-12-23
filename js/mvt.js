// Writing map tiles (Mapbox Vector Tile format), for the map worker.
export const EXT = 4096
export class Out {
  constructor(n = 65536) { this.b = new Uint8Array(n); this.n = 0 }
  room(k) { if (this.n + k > this.b.length) { const b = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); b.set(this.b.subarray(0, this.n)); this.b = b } }
  int(v) { this.room(6); while (v > 127) { this.b[this.n++] = v % 128 | 128; v = Math.floor(v / 128) } this.b[this.n++] = v }
  text(tag, s) { this.int(tag << 3 | 2); this.int(s.length); this.room(s.length); for (let i = 0; i < s.length; i++) this.b[this.n++] = s.charCodeAt(i) }
  add(o) { this.room(o.n); this.b.set(o.b.subarray(0, o.n), this.n); this.n += o.n }
  part(tag, o) { this.int(tag << 3 | 2); this.int(o.n); this.add(o) }
}
export const zig = v => v < 0 ? -v * 2 - 1 : v * 2
// One layer: its features, and, if they carry whole numbers, the names of those numbers and the numbers themselves
export function layer(tile, name, body, keys = [], vals = new Map()) {
  if (!body.n) return; const l = new Out(body.n + 64); l.int(120); l.int(2); l.text(1, name); l.add(body); for (const k of keys) l.text(3, k)
  for (const v of vals.keys()) { const m = new Out(8); m.int(40); m.int(v); l.part(4, m) } l.int(40); l.int(EXT); tile.part(3, l)
}
export const tagged = (vals, list) => { const t = new Out(24); list.forEach((v, j) => { let k = vals.get(v); if (k === undefined) vals.set(v, k = vals.size); t.int(j); t.int(k) }); return t }
