// Ray-traced pictures. First node scripts/trace/export.mjs, then: node scripts/trace/render.mjs <view or all> [width] [rays per pixel] [threads]   -> .shots/film/<view>.png
import { setPriority } from 'node:os'
import { Worker } from 'node:worker_threads'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { load } from './core.mjs'
import { develop } from './finish.mjs'
import { VIEWS } from './views.mjs'
setPriority(10) // the computer stays usable
const [name = 'all', width = 1600, samples, threads = 4] = process.argv.slice(2), list = name === 'all' ? Object.keys(VIEWS) : name.split(',')
mkdirSync('.shots/film', { recursive: true }); let scene, loaded
for (const id of list) {
  const v = VIEWS[id], file = v.open ? 'scene-open' : 'scene-roof'; let t = Date.now()
  if (loaded !== file) { scene = null; scene = load(file); loaded = file; console.log(file, scene.N, 'triangles, tree in', Date.now() - t, 'ms') }
  // traced at double size with one surface per pixel, so that the noise filter sees clean edges; save.py shrinks it
  const w = Number(width) * 2, h = Math.round(Number(width) / (v.shape ?? 16 / 9)) * 2, p = ([x, n, u]) => [x, u, -n], img = new Float32Array(new SharedArrayBuffer(w * h * 64)), next = new Int32Array(new SharedArrayBuffer(4))
  const view = { bounces: 7, density: 0.004, sky: true, exposure: 0.75, fov: 60, ...v, w, h, from: p(v.from), to: p(v.to), samples: Math.max(2, Math.round(Number(samples ?? v.samples ?? 64) / 4)) }; t = Date.now()
  await Promise.all(Array.from({ length: Number(threads) }, () => new Promise((ok, no) => { const k = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { scene, view, img, next } }); k.on('message', (m) => m === 'done' && ok()); k.on('error', no) })))
  const seconds = (Date.now() - t) / 1000, out = develop(img, w, h, view, scene.head.light), raw = `.shots/film/${id}.rgba`
  writeFileSync(raw, out); execFileSync('python', ['scripts/trace/save.py', raw, String(w), String(h), `.shots/film/${id}.png`, view.sky ? 'full' : 'rays'])
  console.log(id, seconds.toFixed(0) + ' s,', view.samples * 4, 'rays per pixel')
}
