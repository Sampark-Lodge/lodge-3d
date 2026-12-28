/** From traced light to a finished photo: noise filter guided by surface colour, direction and distance; glow; the film look of src/render/pipeline.ts. */
export function denoise(img, w, h, strength, samples) {
  const n = w * h, L = new Float32Array(n * 3), V = new Float32Array(n), haze = new Float32Array(n)
  for (let i = 0; i < n; i++) { const o = i * 16; for (let c = 0; c < 3; c++) L[i * 3 + c] = img[o + c] / (img[o + 3 + c] + 0.03); V[i] = Math.max(0, img[o + 12] - img[o + 11] ** 2) }
  // stray bright dots: no pixel may outshine its neighbours on the same surface by much
  { const l = Float32Array.from({ length: n }, (_, i) => L[i * 3] * 0.3 + L[i * 3 + 1] * 0.6 + L[i * 3 + 2] * 0.1), near = []
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; near.length = 0; for (const d of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) { const o = i * 16, u = o + d * 16; if (img[o + 6] * img[u + 6] + img[o + 7] * img[u + 7] + img[o + 8] * img[u + 8] > 0.8 && Math.abs(img[o + 9] - img[u + 9]) < 0.04 * img[o + 9]) near.push(l[i + d]) } near.sort((p, q) => q - p); const top = near.length > 3 ? near[1] * 1.2 + 0.01 : near.length ? near[0] * 2 + 0.05 : 1e9; if (l[i] > top) { const k = top / l[i]; L[i * 3] *= k; L[i * 3 + 1] *= k; L[i * 3 + 2] *= k; V[i] *= k * k } } }
  // with few rays per pixel the pixel itself does not know how uncertain it is: ask the surroundings on the same surface
  { const S = new Float32Array(n), l = Float32Array.from({ length: n }, (_, i) => L[i * 3] * 0.3 + L[i * 3 + 1] * 0.6 + L[i * 3 + 2] * 0.1)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = i * 16; let m = 0, q = 0, v = 0, c = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X, u = j * 16; if (img[o + 6] * img[u + 6] + img[o + 7] * img[u + 7] + img[o + 8] * img[u + 8] < 0.85 || Math.abs(img[o + 9] - img[u + 9]) > 0.05 * img[o + 9]) continue; m += l[j]; q += l[j] * l[j]; v += V[j]; c++ } S[i] = c > 1 ? Math.max(q / c - (m / c) ** 2, v / c / samples) : V[i] }
    V.set(S) }
  let a = L, va = V
  for (let k = 0; k < 5; k++) {
    const s = 1 << k, b = new Float32Array(n * 3), vb = new Float32Array(n)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = i * 16, nx = img[o + 6], ny = img[o + 7], nz = img[o + 8], z = img[o + 9]
      if (img[o + 10] < 0.02) { b[i * 3] = a[i * 3]; b[i * 3 + 1] = a[i * 3 + 1]; b[i * 3 + 2] = a[i * 3 + 2]; continue }
      const l = a[i * 3] * 0.3 + a[i * 3 + 1] * 0.6 + a[i * 3 + 2] * 0.1; let vs = 0, vw = 0
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const X = x + p, Y = y + q; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const e = (2 - Math.abs(p)) * (2 - Math.abs(q)); vs += va[Y * w + X] * e; vw += e }
      const sig = strength * Math.sqrt(vs / vw) + 1e-3; let W = 0, r = 0, g = 0, B = 0, v = 0
      for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) {
        const X = x + p * s, Y = y + q * s; if (X < 0 || Y < 0 || X >= w || Y >= h) continue
        const j = Y * w + X, u = j * 16, d = Math.max(0, nx * img[u + 6] + ny * img[u + 7] + nz * img[u + 8]), da = Math.abs(img[o + 3] - img[u + 3]) + Math.abs(img[o + 4] - img[u + 4]) + Math.abs(img[o + 5] - img[u + 5]), lj = a[j * 3] * 0.3 + a[j * 3 + 1] * 0.6 + a[j * 3 + 2] * 0.1
        const e = [6, 4, 1][Math.abs(p)] * [6, 4, 1][Math.abs(q)] * (p || q ? (d ** 24 + 0.004) * Math.exp(-Math.abs(img[u + 9] - z) / (0.012 * z * s ** 0.5 + 0.02) - da * 3 - Math.abs(l - lj) / sig) : 1)
        W += e; r += a[j * 3] * e; g += a[j * 3 + 1] * e; B += a[j * 3 + 2] * e; v += va[j] * e * e
      }
      b[i * 3] = r / W; b[i * 3 + 1] = g / W; b[i * 3 + 2] = B / W; vb[i] = v / (W * W)
    }
    a = b; va = vb
  }
  // haze is smooth: a wide blur that keeps to the same distance
  let H = Float32Array.from({ length: n }, (_, i) => img[i * 16 + 13])
  for (const s of [1, 3, 7]) for (const [px, py] of [[1, 0], [0, 1]]) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, z = img[i * 16 + 9]; let v = 0, W = 0; for (let q = -3; q <= 3; q++) { const X = x + px * q * s, Y = y + py * q * s; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X, e = Math.exp(-q * q / 5 - Math.abs(img[j * 16 + 9] - z) / (0.08 * z + 0.1)); v += H[j] * e; W += e } haze[i] = v / W }
    H = haze.slice()
  }
  return { light: a, haze: H }
}
const mul = (m, r, g, b) => [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b]
const T2020 = [0.6274, 0.3293, 0.0433, 0.0691, 0.9195, 0.0113, 0.0164, 0.088, 0.8956], F2020 = [1.6605, -0.5876, -0.0728, -0.1246, 1.1329, -0.0083, -0.0182, -0.1006, 1.1187]
const IN = [0.856627, 0.0951212, 0.0482516, 0.137319, 0.761242, 0.101439, 0.111898, 0.0767994, 0.811302], OUT = [1.1271, -0.110607, -0.0164939, -0.14133, 1.157824, -0.0164939, -0.14133, -0.110607, 1.251936]
const curve = (x) => { const a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232 }
export function film(r, g, b) {
  let c = mul(IN, ...mul(T2020, r, g, b)).map((v) => curve(Math.min(1, Math.max(0, (Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.499999))))
  c = mul(F2020, ...mul(OUT, ...c).map((v) => Math.max(0, v) ** 2.2)).map((v) => { v = Math.min(1, Math.max(0, v)); return v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055 })
  const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, t = Math.min(1, Math.max(0, (l - 0.15) / 0.6)), k = t * t * (3 - 2 * t), lo = [-0.012, 0, 0.016], hi = [0.016, 0.004, -0.018]
  return c.map((v, i) => { v = l + (v - l) * 1.28; v += (v * v * (3 - 2 * v) - v) * 0.42; return Math.min(1, Math.max(0, v + lo[i] + (hi[i] - lo[i]) * k)) })
}
export function develop(img, w, h, view, sunLight) {
  const { light, haze } = denoise(img, w, h, view.strength ?? 2.6, view.samples), n = w * h, c = new Float32Array(n * 3), out = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) { const o = i * 16; for (let k = 0; k < 3; k++) c[i * 3 + k] = light[i * 3 + k] * (img[o + 3 + k] + 0.03) * Math.exp(-(view.density ?? 0) * Math.min(img[o + 9], 60) * img[o + 10]) + haze[i] * sunLight[k] }
  // glow of bright things, in three widths
  const glow = new Float32Array(n * 3)
  for (const [f, k] of [[4, 0.03], [16, 0.025], [48, 0.015]]) {
    const W = Math.ceil(w / f) + 1, H = Math.ceil(h / f) + 1; let s = new Float32Array(W * H * 3)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 3, j = (((y / f) | 0) * W + ((x / f) | 0)) * 3, m = Math.max(c[i], c[i + 1], c[i + 2]) * view.exposure, e = Math.min(1, Math.max(0, (m - 1.6) / 3)) / (f * f); for (let q = 0; q < 3; q++) s[j + q] += Math.min(c[i + q], 14) * e }
    for (let p = 0; p < 4; p++) { const d = new Float32Array(s.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let q = 0; q < 3; q++) { let v = 0; for (const [a, b, e] of [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]]) v += s[(Math.min(H - 1, Math.max(0, y + b)) * W + Math.min(W - 1, Math.max(0, x + a))) * 3 + q] * e; d[(y * W + x) * 3 + q] = v / 16 } s = d }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.max(0, (x + 0.5) / f - 0.5), v = Math.max(0, (y + 0.5) / f - 0.5), X = u | 0, Y = v | 0, a = u - X, b = v - Y; for (let q = 0; q < 3; q++) glow[(y * w + x) * 3 + q] += k * 6 * ((s[(Y * W + X) * 3 + q] * (1 - a) + s[(Y * W + X + 1) * 3 + q] * a) * (1 - b) + (s[((Y + 1) * W + X) * 3 + q] * (1 - a) + s[((Y + 1) * W + X + 1) * 3 + q] * a) * b) }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, u = x / w - 0.5, v = y / h - 0.5, q = Math.min(1, Math.max(0, ((u * u + v * v) * 2 - 0.15) / 0.6)), e = view.exposure * (1 - (view.sky ? 0.28 : 0) * q * q * (3 - 2 * q)), cover = view.sky ? 1 : img[i * 16 + 10], back = view.sky || cover < 0.01 ? 0 : 1
    const p = [0, 1, 2].map((k) => (c[i * 3 + k] / (back ? Math.max(cover, 0.05) : 1) + glow[i * 3 + k]) * e), g = (Math.random() - 0.5) * 0.014
    const f = film(...p); for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.min(255, Math.max(0, (f[k] + g) * 255 + 0.5)); out[i * 4 + 3] = cover * 255
  }
  return out
}
