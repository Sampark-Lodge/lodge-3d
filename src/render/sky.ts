/**
 * HDR sky, computed from physics: sunlight scattered once by air (Rayleigh) and haze (Mie) on its way through the atmosphere, with high thin clouds.
 * One picture feeds everything: what is seen, what lights the shade, what shiny things mirror, and the ray-traced pictures.
 */
import { DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat, RepeatWrapping, Vector3 } from 'three'

const GROUND = 6360e3, TOP = 6420e3, RAY = [5.8e-6, 13.5e-6, 33.1e-6], MIE = 9e-6, G = 0.78, POWER = 5.2
const far = (h: number, y: number, r: number) => { const b = h * y; return -b + Math.sqrt(Math.max(0, b * b - h * h + r * r)) }
const depth = (h: number, y: number): [number, number] => {
  const l = far(h, y, TOP), n = 8, d = l / n; let a = 0, m = 0
  for (let i = 0; i < n; i++) { const t = (i + 0.5) * d, q = Math.sqrt(h * h + t * t + 2 * h * t * y) - GROUND; a += Math.exp(-q / 8000) * d; m += Math.exp(-q / 1200) * d }
  return [a, m]
}
/** Colour and strength of the direct sun on a surface facing it. */
export function sunLight(up: number): [number, number, number] {
  const [a, m] = depth(GROUND + 20, up)
  return RAY.map((b) => POWER * Math.exp(-(b * a + MIE * 1.1 * m))) as [number, number, number]
}
function air(dir: number[], sun: number[]): number[] {
  const h0 = GROUND + 20, y = Math.max(dir[1], 0.002), l = far(h0, y, TOP), n = 14, mu = dir[0] * sun[0] + dir[1] * sun[1] + dir[2] * sun[2]
  const pr = 3 / (16 * Math.PI) * (1 + mu * mu), pm = 3 / (8 * Math.PI) * ((1 - G * G) * (1 + mu * mu)) / ((2 + G * G) * (1 + G * G - 2 * G * mu) ** 1.5)
  let a = 0, m = 0, last = 0; const R = [0, 0, 0], S = [0, 0, 0]
  for (let i = 0; i < n; i++) {
    const next = l * ((i + 1) / n) ** 2, d = next - last, t = (next + last) / 2; last = next
    const h = Math.sqrt(h0 * h0 + t * t + 2 * h0 * t * y), q = h - GROUND, hr = Math.exp(-q / 8000) * d, hm = Math.exp(-q / 1200) * d
    a += hr; m += hm
    const [la, lm] = depth(h, (h0 * sun[1] + t * mu) / h)
    for (let c = 0; c < 3; c++) { const e = Math.exp(-(RAY[c] * (a + la) + MIE * 1.1 * (m + lm))); R[c] += e * hr; S[c] += e * hm }
  }
  // light scattered more than once fills the sky evenly; single scattering alone comes out about a third too dark
  return [0, 1, 2].map((c) => POWER * (R[c] * RAY[c] * pr + S[c] * MIE * pm) * 1.35)
}
const hash = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b }
const fbm = (x: number, y: number) => { let v = 0, s = 0.5; for (let i = 0; i < 6; i++) { v += noise(x, y) * s; x = x * 2.03 + 17; y = y * 2.03 + 9; s *= 0.5 } return v }

/** Sky in all directions; below the horizon the light thrown back by sunny fields. */
export function hdrSky(sun: Vector3, w = 1024): DataTexture {
  const h = w / 2, s = sun.toArray(), W = w / 8, H = h / 8, base = new Float32Array((W + 1) * (H + 1) * 3), lit = sunLight(Math.max(0.03, s[1]))
  const dirOf = (u: number, v: number) => { const a = (u - 0.5) * 2 * Math.PI, b = (v - 0.5) * Math.PI; return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)] }
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) base.set(air(dirOf(i / W, 0.5 + j / H / 2), s), (j * (W + 1) + i) * 3)
  const data = new Uint16Array(w * h * 4), one = DataUtils.toHalfFloat(1), ground = [0.17, 0.18, 0.1].map((a, c) => a / Math.PI * (lit[c] * Math.max(0, s[1]) + 0.9))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = dirOf((x + 0.5) / w, (y + 0.5) / h), o = (y * w + x) * 4, u = (x + 0.5) / w * W, v = Math.max(0, ((y + 0.5) / h - 0.5) * 2) * H, i = Math.min(W - 1, u | 0), j = Math.min(H - 1, v | 0), p = u - i, q = v - j
    let cloud = 0, thick = 0
    if (d[1] > 0.01) {
      const k = 1 / (d[1] + 0.08), a = d[0] * k * 0.9, b = d[2] * k * 1.7, f = fbm(a + fbm(a * 2, b * 2) * 0.7, b)
      cloud = Math.min(1, Math.max(0, (f - 0.46) * 3.4)) * Math.min(1, d[1] * 7) * 0.75; thick = Math.max(0, f - 0.5) * 2
    }
    const mu = Math.max(0, d[0] * s[0] + d[1] * s[1] + d[2] * s[2]), glow = 0.2 + 0.7 * mu ** 8
    for (let c = 0; c < 3; c++) {
      const e = (yy: number, xx: number) => base[(yy * (W + 1) + xx) * 3 + c]
      let L = (e(j, i) * (1 - p) + e(j, i + 1) * p) * (1 - q) + (e(j + 1, i) * (1 - p) + e(j + 1, i + 1) * p) * q
      L += (lit[c] * glow * (1 - thick * 0.45) * 0.5 - L) * cloud
      if (d[1] < 0) { const t = Math.min(1, -d[1] * 5); L += (ground[c] - L) * t }
      data[o + c] = DataUtils.toHalfFloat(Math.min(L, 60))
    }
    data[o + 3] = one
  }
  const t = new DataTexture(data, w, h, RGBAFormat, HalfFloatType)
  t.mapping = EquirectangularReflectionMapping; t.colorSpace = LinearSRGBColorSpace; t.minFilter = t.magFilter = LinearFilter; t.wrapS = RepeatWrapping; t.needsUpdate = true
  return t
}
