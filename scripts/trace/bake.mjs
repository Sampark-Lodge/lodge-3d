// Bakes the light that bounces around inside the building into public/light.bin (read by src/render/surface.ts), with the roof on and with it lifted.
// First node scripts/trace/export.mjs, then: node scripts/trace/bake.mjs [rays] [threads]
import { setPriority } from 'node:os'
import { Worker } from 'node:worker_threads'
import { writeFileSync } from 'node:fs'
import { load } from './core.mjs'
setPriority(10) // the computer stays usable
const [rays = 96, threads = 4] = process.argv.slice(2).map(Number), min = [-0.6, 0.05, -34.6], size = [35.2, 7.6, 35.2], n = [64, 14, 64], step = size.map((s, i) => s / n[i]), total = n[0] * n[1] * n[2]
const pack = (r, g, b) => { // three numbers sharing one exponent (RGB9E5)
  const m = Math.max(r, g, b, 1e-9); let e = Math.max(-16, Math.floor(Math.log2(m))) + 16, d = 2 ** (e - 24); if (Math.floor(m / d + 0.5) === 512) { d *= 2; e++ }
  return ((e << 27) | (Math.floor(b / d + 0.5) << 18) | (Math.floor(g / d + 0.5) << 9) | Math.floor(r / d + 0.5)) >>> 0
}
const grids = []
for (const file of ['scene-roof', 'scene-open']) {
  const t = Date.now(), scene = load(file), data = new Float32Array(new SharedArrayBuffer(total * 72)), bad = new Uint8Array(new SharedArrayBuffer(total)), next = new Int32Array(new SharedArrayBuffer(4))
  const bake = { n, min, step, rays, data, bad, light: { lamp: 45 } }
  await Promise.all(Array.from({ length: threads }, () => new Promise((ok, no) => { const k = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { scene, bake, next } }); k.on('message', (m) => m === 'done' && ok()); k.on('error', no) })))
  // points inside walls take the light of their neighbours
  let left = bad.reduce((a, b) => a + b, 0); const inWalls = left
  for (let pass = 0; pass < 12 && left; pass++) {
    const was = bad.slice()
    for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
      const i = (z * n[1] + y) * n[0] + x; if (!was[i]) continue; let c = 0; const s = new Float64Array(18)
      for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + d; if (X < 0 || Y < 0 || Z < 0 || X >= n[0] || Y >= n[1] || Z >= n[2]) continue; const j = (Z * n[1] + Y) * n[0] + X; if (was[j]) continue; c++; for (let k = 0; k < 18; k++) s[k] += data[j * 18 + k] }
      if (c) { for (let k = 0; k < 18; k++) data[i * 18 + k] = s[k] / c; bad[i] = 0; left-- }
    }
  }
  const out = new Uint32Array(total * 6)
  for (let q = 0; q < 6; q++) for (let i = 0; i < total; i++) { const o = (i * 6 + q) * 3; out[q * total + i] = pack(data[o], data[o + 1], data[o + 2]) }
  grids.push(Buffer.from(out.buffer)); console.log(file, total, 'points,', inWalls, 'inside walls,', ((Date.now() - t) / 1000).toFixed(0), 's')
}
writeFileSync('public/light.bin', Buffer.concat([Buffer.from(new Float32Array([...min, ...size, ...n, 0, 0, 0]).buffer), ...grids])); console.log('public/light.bin', (total * 48 / 1e6).toFixed(1), 'MB')
