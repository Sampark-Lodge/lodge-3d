import { parentPort, workerData } from 'node:worker_threads'
import { tracer } from './core.mjs'
const { scene, view, img, bake, next } = workerData, t = tracer(scene, view ? view.light : { ...bake.light, lampsApart: true, boost: (x, z) => (x > 1.9 && x < 17.7 && z < -7.4 && z > -14.5 ? 3 : 1) }), out = [0, 0, 0], aov = new Float64Array(9)
if (view) {
  const { w, h, from, to, fov, samples, bounces, density, focus, lens } = view, f = to.map((v, i) => v - from[i]), l = Math.hypot(...f); f.forEach((v, i) => { f[i] = v / l })
  const rl = Math.hypot(f[2], f[0]), R = [-f[2] / rl, 0, f[0] / rl], U = [R[1] * f[2] - R[2] * f[1], R[2] * f[0] - R[0] * f[2], R[0] * f[1] - R[1] * f[0]], k = Math.tan(fov * Math.PI / 360), e = scene.head.light
  for (let y; (y = Atomics.add(next, 0, 1)) < h;) {
    for (let x = 0; x < w; x++) {
      t.seed(y * w + x + 77); const o = (y * w + x) * 16
      for (let s = 0; s < samples; s++) {
        // tight around the middle of the pixel
        const j1 = (s * 0.7548776662 + t.rnd() / samples) % 1, j2 = (s * 0.5698402910 + t.rnd() / samples) % 1, tent = (q) => (q < 0.5 ? Math.sqrt(2 * q) - 1 : 1 - Math.sqrt(2 - 2 * q))
        const u = ((x + 0.5 + tent(j1) * 0.15) / w * 2 - 1) * k * w / h, v = (1 - (y + 0.5 + tent(j2) * 0.15) / h * 2) * k
        let dx = f[0] + R[0] * u + U[0] * v, dy = f[1] + R[1] * u + U[1] * v, dz = f[2] + R[2] * u + U[2] * v, ox = from[0], oy = from[1], oz = from[2]
        if (lens) { const a = t.rnd() * 6.2832, q = Math.sqrt(t.rnd()) * lens, p = Math.cos(a) * q, r = Math.sin(a) * q, fx = R[0] * p + U[0] * r, fy = R[1] * p + U[1] * r, fz = R[2] * p + U[2] * r; ox += fx; oy += fy; oz += fz; dx = dx * focus - fx; dy = dy * focus - fy; dz = dz * focus - fz }
        const d = Math.hypot(dx, dy, dz); dx /= d; dy /= d; dz /= d
        t.radiance(ox, oy, oz, dx, dy, dz, bounces, out, aov)
        const cap = view.cap ?? 24, top = Math.max(out[0], out[1], out[2]), c = top > cap ? cap / top : 1; const q = (out[0] * 0.3 + out[1] * 0.6 + out[2] * 0.1) * c / (aov[0] * 0.3 + aov[1] * 0.6 + aov[2] * 0.1 + 0.03)
        img[o] += out[0] * c; img[o + 1] += out[1] * c; img[o + 2] += out[2] * c; for (let i = 0; i < 6; i++) img[o + 3 + i] += aov[i]; img[o + 9] += Math.min(aov[6], 500); img[o + 10] += aov[7]; img[o + 11] += q; img[o + 12] += q * q
        if (density && (view.sky || aov[7])) img[o + 13] += t.haze(ox, oy, oz, dx, dy, dz, aov[6], density)
      }
      for (let i = 0; i < 14; i++) img[o + i] /= samples
    }
    if (y % 20 === 0) parentPort.postMessage(y)
  }
} else {
  const { n, min, step, rays, data, bad } = bake, [nx, ny, nz] = n, G = (1 + Math.sqrt(5)) / 2
  for (let z; (z = Atomics.add(next, 0, 1)) < nz;) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const i = (z * ny + y) * nx + x, p = [min[0] + (x + 0.5) * step[0], min[1] + (y + 0.5) * step[1], min[2] + (z + 0.5) * step[2]]; t.seed(i * 7 + 3); const turn = t.rnd(); let inside = 0
    for (let r = 0; r < rays; r++) {
      const c = 1 - 2 * (r + t.rnd()) / rays, s = Math.sqrt(1 - c * c), a = (r / G + turn) * 2 * Math.PI, d = [Math.cos(a) * s, c, Math.sin(a) * s]
      t.radiance(...p, ...d, 5, out, aov); if (aov[7] && aov[8]) inside++
      const top = Math.max(...out), k = 4 * Math.PI / rays * (top > 12 ? 12 / top : 1)
      for (let q = 0; q < 6; q++) { const m = (q % 2 ? -1 : 1) * d[q >> 1]; if (m > 0) for (let e = 0; e < 3; e++) data[(i * 6 + q) * 3 + e] += out[e] * m * k }
    }
    t.lampsTo(...p, (dx, dy, dz, r, g, b) => { for (let q = 0; q < 6; q++) { const m = (q % 2 ? -1 : 1) * [dx, dy, dz][q >> 1]; if (m > 0) { const o = (i * 6 + q) * 3; data[o] += r * m; data[o + 1] += g * m; data[o + 2] += b * m } } })
    bad[i] = inside > rays * 0.22 ? 1 : 0
  }
}
parentPort.postMessage('done')
