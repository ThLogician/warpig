// The page's line to the map worker: ask for something, get a promise.
let worker, n = 0; const wait = new Map()
export function ask(q, move = []) {
  if (!worker) { worker = new Worker(new URL('./tiles.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data: d }) => { const w = wait.get(d.id); wait.delete(d.id); 'bad' in d ? w?.[1](Error(d.bad)) : w?.[0](d.out) } }
  return new Promise((ok, no) => { wait.set(++n, [ok, no]); worker.postMessage({ ...q, id: n }, move) })
}
