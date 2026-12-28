/**
 * Path tracer: follows light backwards from the camera through the real scene, bounce by bounce, on the processor.
 * Sun as a disc, HDR sky, glowing lamps, GGX reflection, light through leaves and cloth, glass, haze.
 */
import { readFileSync } from 'node:fs'

const shared = (T, n) => new T(new SharedArrayBuffer(n * T.BYTES_PER_ELEMENT))
/** Reads an exported scene and builds the search tree (boxes in boxes, surface area rule). */
export function load(name) {
  const head = JSON.parse(readFileSync(`.shots/${name}.json`)), bufs = Array.from({ length: head.parts }, (_, i) => readFileSync(`.shots/${name}.${i}.bin`)), all = Buffer.concat(bufs), N = head.count
  let at = 0; const take = (T, n) => { const a = shared(T, n); new Uint8Array(a.buffer).set(all.subarray(at, at + a.byteLength)); at += a.byteLength; return a }
  const pos = take(Float32Array, N * 9), nor = take(Float32Array, N * 9), uv = take(Float32Array, N * 6), col = take(Uint8Array, N * 9), id = take(Uint16Array, N), sky = take(Float32Array, head.sky.w * head.sky.h * 4)
  const pics = head.pics.map((p) => ({ ...p, data: take(Uint8Array, p.w * p.h * 4) }))
  const order = new Uint32Array(N), cen = new Float32Array(N * 3), lo = new Float32Array(N * 3), hi = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) { order[i] = i; for (let c = 0; c < 3; c++) { const a = pos[i * 9 + c], b = pos[i * 9 + 3 + c], d = pos[i * 9 + 6 + c]; lo[i * 3 + c] = Math.min(a, b, d); hi[i * 3 + c] = Math.max(a, b, d); cen[i * 3 + c] = (lo[i * 3 + c] + hi[i * 3 + c]) / 2 } }
  // node: 6 floats of box; info: [first child or first triangle, count (0 = inner)]; children stand side by side
  const box = shared(Float32Array, N * 2 * 6), info = shared(Int32Array, N * 2 * 2), BINS = 12
  let nodes = 1; const todo = [[0, 0, N]], bl = new Float32Array(BINS * 3), bh = new Float32Array(BINS * 3), bn = new Int32Array(BINS), rl = new Float32Array(BINS)
  const area = (a, b, c) => (a < 0 ? 0 : a * b + b * c + c * a)
  while (todo.length) {
    const [node, from, to] = todo.pop(), n = to - from, L = [1e30, 1e30, 1e30], H = [-1e30, -1e30, -1e30], CL = [1e30, 1e30, 1e30], CH = [-1e30, -1e30, -1e30]
    for (let i = from; i < to; i++) { const t = order[i] * 3; for (let c = 0; c < 3; c++) { if (lo[t + c] < L[c]) L[c] = lo[t + c]; if (hi[t + c] > H[c]) H[c] = hi[t + c]; const m = cen[t + c]; if (m < CL[c]) CL[c] = m; if (m > CH[c]) CH[c] = m } }
    box.set([...L, ...H], node * 6)
    let best = n * area(H[0] - L[0], H[1] - L[1], H[2] - L[2]), axis = -1, cut = 0
    if (n > 2) for (let c = 0; c < 3; c++) {
      const w = CH[c] - CL[c]; if (w < 1e-7) continue
      bl.fill(1e30); bh.fill(-1e30); bn.fill(0); const k = BINS * 0.9999 / w
      for (let i = from; i < to; i++) { const t = order[i] * 3, b = ((cen[t + c] - CL[c]) * k) | 0; bn[b]++; for (let e = 0; e < 3; e++) { if (lo[t + e] < bl[b * 3 + e]) bl[b * 3 + e] = lo[t + e]; if (hi[t + e] > bh[b * 3 + e]) bh[b * 3 + e] = hi[t + e] } }
      let a = [1e30, 1e30, 1e30], z = [-1e30, -1e30, -1e30], m = 0
      const grow = (b) => { for (let e = 0; e < 3; e++) { a[e] = Math.min(a[e], bl[b * 3 + e]); z[e] = Math.max(z[e], bh[b * 3 + e]) } m += bn[b]; return m * area(z[0] - a[0], z[1] - a[1], z[2] - a[2]) }
      for (let b = BINS - 1; b > 0; b--) rl[b] = grow(b)
      a = [1e30, 1e30, 1e30]; z = [-1e30, -1e30, -1e30]; m = 0
      for (let b = 0; b < BINS - 1; b++) { const s = grow(b) + rl[b + 1]; if (m && m < n && s < best) { best = s; axis = c; cut = b } }
    }
    if (axis < 0) { if (n <= 8) { info[node * 2] = from; info[node * 2 + 1] = n; continue } axis = 0; cut = -1 }
    let i = from, j = to - 1
    if (cut < 0) i = (from + to) >> 1
    else { const k = BINS * 0.9999 / (CH[axis] - CL[axis]); while (i <= j) { if ((((cen[order[i] * 3 + axis] - CL[axis]) * k) | 0) <= cut) i++; else { const q = order[i]; order[i] = order[j]; order[j--] = q } } }
    info[node * 2] = nodes; info[node * 2 + 1] = 0; todo.push([nodes, from, i], [nodes + 1, i, to]); nodes += 2
  }
  const T = shared(Float32Array, N * 9), NO = shared(Float32Array, N * 9), UV = shared(Float32Array, N * 6), CO = shared(Uint8Array, N * 9), ID = shared(Uint16Array, N)
  for (let i = 0; i < N; i++) {
    const s = order[i]; for (let c = 0; c < 3; c++) { T[i * 9 + c] = pos[s * 9 + c]; T[i * 9 + 3 + c] = pos[s * 9 + 3 + c] - pos[s * 9 + c]; T[i * 9 + 6 + c] = pos[s * 9 + 6 + c] - pos[s * 9 + c] }
    NO.set(nor.subarray(s * 9, s * 9 + 9), i * 9); UV.set(uv.subarray(s * 6, s * 6 + 6), i * 6); CO.set(col.subarray(s * 9, s * 9 + 9), i * 9); ID[i] = id[s]
  }
  return { head, N, T, NO, UV, CO, ID, box: box.slice(0, 0) && box, info, sky, pics }
}

const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
const PI = Math.PI

export function tracer(S, opt = {}) {
  const { T, NO, UV, CO, ID, box, info, sky, pics, head } = S, mats = head.mats, SW = head.sky.w, SH = head.sky.h, sun = head.sun, lamp = opt.lamp ?? 8, sunSize = opt.sunSize ?? 0.0075, sunE = head.light.map((v) => v * (opt.sun ?? 1)), skyK = opt.sky ?? 1
  const special = Uint8Array.from(mats, (m) => (m.clear ? 1 : m.cut || m.blend ? 2 : 0)), frost = mats.map((m) => m.clear && m.rough > 0.3)
  let seed = 1
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  // lamps: every glowing triangle, chosen by size
  const lights = [], sums = []; let total = 0
  for (let i = 0; i < S.N; i++) { const m = mats[ID[i]]; if (m.emit[0] > 0 && !m.emitMap && !m.map) { const a = Math.hypot(T[i * 9 + 4] * T[i * 9 + 8] - T[i * 9 + 5] * T[i * 9 + 7], T[i * 9 + 5] * T[i * 9 + 6] - T[i * 9 + 3] * T[i * 9 + 8], T[i * 9 + 3] * T[i * 9 + 7] - T[i * 9 + 4] * T[i * 9 + 6]) / 2; total += a; lights.push(i); sums.push(total) } }
  const LN = new Float32Array(lights.length * 3); lights.forEach((i, k) => { const o = i * 9, x = T[o + 4] * T[o + 8] - T[o + 5] * T[o + 7], y = T[o + 5] * T[o + 6] - T[o + 3] * T[o + 8], z = T[o + 3] * T[o + 7] - T[o + 4] * T[o + 6], l = Math.hypot(x, y, z) || 1; LN.set([x / l, y / l, z / l], k * 3) })
  const isLamp = mats.map((m) => m.emit[0] > 0 && !m.emitMap && !m.map), glow = mats.map((m, i) => (isLamp[i] ? [1, 0.88, 0.7].map((v) => v * lamp) : m.emitMap ? [0.9, 0.9, 0.9] : null))

  const tex = new Float64Array(4)
  const pick = (t, u, v, srgb) => {
    const p = pics[t.i]; u = u * t.repeat[0] + t.offset[0]; v = v * t.repeat[1] + t.offset[1]
    if (t.wrap) { u -= Math.floor(u); v -= Math.floor(v) } else { u = Math.min(1, Math.max(0, u)); v = Math.min(1, Math.max(0, v)) }
    if (t.flip) v = 1 - v
    const d = p.data, w = p.w, h = p.h
    if (t.sharp || w <= 64) { const o = (Math.min(h - 1, (v * h) | 0) * w + Math.min(w - 1, (u * w) | 0)) * 4; for (let c = 0; c < 3; c++) tex[c] = srgb ? LIN[d[o + c]] : d[o + c] / 255; tex[3] = d[o + 3] / 255; return }
    const x = u * w - 0.5, y = v * h - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i0 = (i + w) % w, i1 = (i + 1) % w, j0 = (j + h) % h, j1 = (j + 1) % h
    const o0 = (j0 * w + i0) * 4, o1 = (j0 * w + i1) * 4, o2 = (j1 * w + i0) * 4, o3 = (j1 * w + i1) * 4, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b
    for (let c = 0; c < 4; c++) tex[c] = srgb && c < 3 ? LIN[d[o0 + c]] * w0 + LIN[d[o1 + c]] * w1 + LIN[d[o2 + c]] * w2 + LIN[d[o3 + c]] * w3 : (d[o0 + c] * w0 + d[o1 + c] * w1 + d[o2 + c] * w2 + d[o3 + c] * w3) / 255
  }
  const uvAt = (i, u, v) => { const w = 1 - u - v; tu = UV[i * 6] * w + UV[i * 6 + 2] * u + UV[i * 6 + 4] * v; tv = UV[i * 6 + 1] * w + UV[i * 6 + 3] * u + UV[i * 6 + 5] * v }
  let tu = 0, tv = 0, hitI = -1, hitT = 0, hitU = 0, hitV = 0, clearR = 1, clearG = 1, clearB = 1
  const stack = new Int32Array(96), near = new Float64Array(96)
  /** Nearest hit, or with `any` only the question whether the way is free (glass lets light through). */
  const cast = (ox, oy, oz, dx, dy, dz, max, any) => {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, node = 0; hitI = -1; hitT = max
    for (;;) {
      const n = info[node * 2 + 1]
      if (n) {
        for (let i = info[node * 2], e = i + n; i < e; i++) {
          const o = i * 9, ax = T[o + 3], ay = T[o + 4], az = T[o + 5], bx = T[o + 6], by = T[o + 7], bz = T[o + 8]
          const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det > -1e-14 && det < 1e-14) continue
          const f = 1 / det, sx = ox - T[o], sy = oy - T[o + 1], sz = oz - T[o + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue
          const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue
          const t = (bx * qx + by * qy + bz * qz) * f; if (t <= 1e-5 || t >= hitT) continue
          const k = special[ID[i]]
          if (k === 2) { const m = mats[ID[i]]; uvAt(i, u, v); pick(m.map, tu, tv, false); if (tex[3] * m.opacity < (m.cut || (any ? 0.5 : rnd()))) continue }
          if (any) { if (k === 1) { const m = mats[ID[i]], c = frost[ID[i]] ? 0.35 : 0.8; clearR *= c * (0.5 + m.color[0] / 2); clearG *= c * (0.5 + m.color[1] / 2); clearB *= c * (0.5 + m.color[2] / 2); continue } hitI = i; return true }
          hitT = t; hitI = i; hitU = u; hitV = v
        }
      } else {
        const a = info[node * 2], b = a + 1; let ta = 1e30, tb = 1e30
        for (let k = 0; k < 2; k++) {
          const o = (a + k) * 6, x0 = (box[o] - ox) * ix, x1 = (box[o + 3] - ox) * ix, y0 = (box[o + 1] - oy) * iy, y1 = (box[o + 4] - oy) * iy, z0 = (box[o + 2] - oz) * iz, z1 = (box[o + 5] - oz) * iz
          const l = Math.max(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, z0 < z1 ? z0 : z1, 0), h = Math.min(x0 > x1 ? x0 : x1, y0 > y1 ? y0 : y1, z0 > z1 ? z0 : z1, hitT)
          if (l <= h * 1.0000004) { if (k) tb = l; else ta = l }
        }
        if (ta < 1e30 || tb < 1e30) { if (ta <= tb) { if (tb < 1e30) { stack[sp] = b; near[sp++] = tb } node = a } else { if (ta < 1e30) { stack[sp] = a; near[sp++] = ta } node = b } continue }
      }
      do { if (!sp) return hitI >= 0; sp-- } while (near[sp] >= hitT)
      node = stack[sp]
    }
  }
  const skyAt = (x, y, z, out) => {
    const u = (Math.atan2(z, x) / (2 * PI) + 0.5) * SW - 0.5, v = (Math.asin(Math.max(-1, Math.min(1, y))) / PI + 0.5) * SH - 0.5, i = Math.floor(u), j = Math.max(0, Math.min(SH - 2, Math.floor(v))), a = u - i, b = Math.max(0, Math.min(1, v - j)), i0 = (i + SW) % SW, i1 = (i + 1) % SW
    for (let c = 0; c < 3; c++) out[c] = skyK * ((sky[(j * SW + i0) * 4 + c] * (1 - a) + sky[(j * SW + i1) * 4 + c] * a) * (1 - b) + (sky[((j + 1) * SW + i0) * 4 + c] * (1 - a) + sky[((j + 1) * SW + i1) * 4 + c] * a) * b)
  }
  /** Lamps that matter around a point: remembered for each cell of 0.7 m, found by looking from it at the strongest ones. */
  const cells = new Map(), LA = Float32Array.from(sums, (v, i) => v - (i ? sums[i - 1] : 0))
  const lampsAt = (x, y, z) => {
    const X = Math.floor(x / 0.7), Y = Math.floor(y / 0.7), Z = Math.floor(z / 0.7), key = (X + 500) * 4e6 + (Y + 500) * 2000 + Z + 1000; let c = cells.get(key); if (c) return c
    const all = []
    for (let i = 0; i < lights.length; i++) { const o = lights[i] * 9, dx = T[o] + (T[o + 3] + T[o + 6]) / 3 - x, dy = T[o + 1] + (T[o + 4] + T[o + 7]) / 3 - y, dz = T[o + 2] + (T[o + 5] + T[o + 8]) / 3 - z, l2 = dx * dx + dy * dy + dz * dz, l = Math.sqrt(l2); if (l2 > 1000) continue; const f = -(LN[i * 3] * dx + LN[i * 3 + 1] * dy + LN[i * 3 + 2] * dz) / l; all.push([LA[i] * Math.max(0.05, f) / (l2 + 0.4), i, dx / l, dy / l, dz / l, l]) }
    all.sort((a, b) => b[0] - a[0]); c = { ids: [], sum: [] }; let s = 0; const keepI = hitI, keepT = hitT, keepU = hitU, keepV = hitV
    for (const [w, i, dx, dy, dz, l] of all.slice(0, 90)) { s += w * (cast(x, y, z, dx, dy, dz, l - 0.02, true) ? 0.04 : 1); c.ids.push(i); c.sum.push(s) }
    hitI = keepI; hitT = keepT; hitU = keepU; hitV = keepV; cells.set(key, c); return c
  }
  // small procedural grain, the same idea as in src/render/surface.ts
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
  const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const e = (c) => (hash(i, j, c) * (1 - u) + hash(i + 1, j, c) * u) * (1 - v) + (hash(i, j + 1, c) * (1 - u) + hash(i + 1, j + 1, c) * u) * v; return e(k) * (1 - w) + e(k + 1) * w }

  const sk = [0, 0, 0]
  /** Light coming from direction d to point o. `aov` receives surface colour, normal, distance and coverage of the first hit. */
  const radiance = (ox, oy, oz, dx, dy, dz, most, out, aov) => {
    let tr = 1, tg = 1, tb = 1, sharp = !opt.lampsApart, first = true, r = 0, g = 0, b = 0, first2 = true
    if (aov) { aov[0] = aov[1] = aov[2] = 1; aov[3] = aov[4] = aov[5] = 0; aov[6] = 1e3; aov[7] = 0 }
    for (let depth = 0, extra = 0; depth < most; depth++) {
      if (!cast(ox, oy, oz, dx, dy, dz, 1e9, false)) { skyAt(dx, dy, dz, sk); r += tr * sk[0]; g += tg * sk[1]; b += tb * sk[2]; break }
      const i = hitI, id = ID[i], m = mats[id], w = 1 - hitU - hitV, n9 = i * 9, px = ox + dx * hitT, py = oy + dy * hitT, pz = oz + dz * hitT
      let gx = T[n9 + 4] * T[n9 + 8] - T[n9 + 5] * T[n9 + 7], gy = T[n9 + 5] * T[n9 + 6] - T[n9 + 3] * T[n9 + 8], gz = T[n9 + 3] * T[n9 + 7] - T[n9 + 4] * T[n9 + 6]; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl
      if (first && aov) { aov[7] = 1; aov[6] = hitT; aov[8] = !m.two && gx * dx + gy * dy + gz * dz > 0 ? 1 : 0 }
      let nx = NO[n9] * w + NO[n9 + 3] * hitU + NO[n9 + 6] * hitV, ny = NO[n9 + 1] * w + NO[n9 + 4] * hitU + NO[n9 + 7] * hitV, nz = NO[n9 + 2] * w + NO[n9 + 5] * hitU + NO[n9 + 8] * hitV
      if (gx * dx + gy * dy + gz * dz > 0) { gx = -gx; gy = -gy; gz = -gz }
      if (nx * gx + ny * gy + nz * gz < 0) { nx = -nx; ny = -ny; nz = -nz }
      uvAt(i, hitU, hitV); const uu = tu, vv = tv
      let cr = m.color[0], cg = m.color[1], cb = m.color[2]
      if (m.map) { pick(m.map, uu, vv, true); cr *= tex[0]; cg *= tex[1]; cb *= tex[2] }
      if (m.vertex) { cr *= (CO[n9] * w + CO[n9 + 3] * hitU + CO[n9 + 6] * hitV) / 255; cg *= (CO[n9 + 1] * w + CO[n9 + 4] * hitU + CO[n9 + 7] * hitV) / 255; cb *= (CO[n9 + 2] * w + CO[n9 + 5] * hitU + CO[n9 + 8] * hitV) / 255 }
      if (glow[id]) { let e = glow[id]; if (m.emitMap) { pick(m.emitMap, uu, vv, true); e = [e[0] * tex[0], e[1] * tex[1], e[2] * tex[2]] } if (sharp || !isLamp[id]) { r += tr * e[0]; g += tg * e[1]; b += tb * e[2] } if (first && aov) { aov[3] = nx; aov[4] = ny; aov[5] = nz } break }
      let rough = m.rough
      if (m.roughMap) { pick(m.roughMap, uu, vv, false); rough *= tex[1] }
      const through = m.clear ? 0 : m.through
      if (m.clear && !frost[id]) { // window glass: a mirror at flat angles, otherwise clear
        const c = Math.min(1, Math.abs(nx * dx + ny * dy + nz * dz)), F = 0.04 + 0.96 * (1 - c) ** 5
        if (rnd() < Math.min(1, F * 1.9)) { const k = 2 * (dx * nx + dy * ny + dz * nz); dx -= k * nx; dy -= k * ny; dz -= k * nz; ox = px + gx * 1e-3; oy = py + gy * 1e-3; oz = pz + gz * 1e-3 }
        else { tr *= 0.5 + cr / 2; tg *= 0.5 + cg / 2; tb *= 0.5 + cb / 2; ox = px - gx * 1e-3; oy = py - gy * 1e-3; oz = pz - gz * 1e-3 }
        if (++extra < 5) depth--; continue
      }
      if (m.normal) {
        const u6 = i * 6, du1 = UV[u6 + 2] - UV[u6], dv1 = UV[u6 + 3] - UV[u6 + 1], du2 = UV[u6 + 4] - UV[u6], dv2 = UV[u6 + 5] - UV[u6 + 1], q = du1 * dv2 - du2 * dv1
        if (Math.abs(q) > 1e-12) {
          let ax = (T[n9 + 3] * dv2 - T[n9 + 6] * dv1) / q, ay = (T[n9 + 4] * dv2 - T[n9 + 7] * dv1) / q, az = (T[n9 + 5] * dv2 - T[n9 + 8] * dv1) / q, bx = (T[n9 + 6] * du1 - T[n9 + 3] * du2) / q, by = (T[n9 + 7] * du1 - T[n9 + 4] * du2) / q, bz = (T[n9 + 8] * du1 - T[n9 + 5] * du2) / q
          const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1; pick(m.normal, uu, vv, false)
          const x = (tex[0] * 2 - 1) * m.bump / la, y = (tex[1] * 2 - 1) * m.bump / lb, z = tex[2] * 2 - 1; nx = nx * z + ax * x + bx * y; ny = ny * z + ay * x + by * y; nz = nz * z + az * x + bz * y
        }
      }
      if (m.metal < 0.6) {
        const k = noise(px * 1.7, py * 1.7, pz * 1.7) * 0.6 + noise(px * 5.3, py * 5.3, pz * 5.3) * 0.4, s = 1 + (k - 0.5) * 0.16; rough = Math.min(1, rough * (0.78 + 0.44 * k)); cr *= s; cg *= s; cb *= s
        if (first && hitT < 9) { const f = (m.rough > 0.6 ? 0.22 : 0.07) / (1 + hitT * hitT * 0.05), q = 140; nx += (noise(px * q, py * q, pz * q) - 0.5) * f; ny += (noise(px * q + 31, py * q, pz * q) - 0.5) * f; nz += (noise(px * q, py * q + 17, pz * q) - 0.5) * f }
      }
      let nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl
      let nv = -(nx * dx + ny * dy + nz * dz); if (nv < 0.02) { const k = 0.02 - nv; nx -= dx * k; ny -= dy * k; nz -= dz * k; nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl; nv = Math.max(0.01, -(nx * dx + ny * dy + nz * dz)) }
      const metal = rnd() < m.metal, a2 = Math.max(0.0009, rough ** 4), f0r = metal ? cr : 0.04, f0g = metal ? cg : 0.04, f0b = metal ? cb : 0.04, pass = frost[id] ? 0.9 : through
      if (first && aov) { const k = m.metal; aov[0] = cr * (1 - k) + k * Math.max(cr, 0.3); aov[1] = cg * (1 - k) + k * Math.max(cg, 0.3); aov[2] = cb * (1 - k) + k * Math.max(cb, 0.3); aov[3] = nx; aov[4] = ny; aov[5] = nz }
      first = false
      // sun: a point on its disc
      const o1x = px + gx * 1.5e-3, o1y = py + gy * 1.5e-3, o1z = pz + gz * 1.5e-3
      {
        const an = rnd() * 2 * PI, q = Math.sqrt(rnd()) * sunSize; let lx = sun[0] + Math.cos(an) * q * sun[2] , ly = sun[1] + Math.sin(an) * q, lz = sun[2] - Math.cos(an) * q * sun[0]; const l = Math.hypot(lx, ly, lz); lx /= l; ly /= l; lz /= l
        const c = nx * lx + ny * ly + nz * lz, cg0 = gx * lx + gy * ly + gz * lz, front = c > 0 && cg0 > 0
        if ((front || (pass && c < 0)) && sunE[0] > 0) {
          clearR = clearG = clearB = 1; const s = front ? 1 : -1
          if (!cast(px + gx * 1.5e-3 * s, py + gy * 1.5e-3 * s, pz + gz * 1.5e-3 * s, lx, ly, lz, 1e9, true)) {
            let kr = 0, kg = 0, kb = 0
            if (!metal) { const k = Math.abs(c) / PI * (front ? 0.96 : pass); kr = cr * k; kg = cg * k; kb = cb * k }
            if (front) {
              let hx = lx - dx, hy = ly - dy, hz = lz - dz; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl
              const nh = Math.max(0, nx * hx + ny * hy + nz * hz), vh = Math.max(0, -(dx * hx + dy * hy + dz * hz)), wide = Math.max(a2, 0.0006), D = wide / (PI * (nh * nh * (wide - 1) + 1) ** 2), V = 0.5 / (c * Math.sqrt(nv * nv * (1 - wide) + wide) + nv * Math.sqrt(c * c * (1 - wide) + wide)), F = (1 - vh) ** 5, k = Math.min(D * V * c, 6)
              kr += (f0r + (1 - f0r) * F) * k; kg += (f0g + (1 - f0g) * F) * k; kb += (f0b + (1 - f0b) * F) * k
            }
            r += tr * kr * sunE[0] * clearR; g += tg * kg * sunE[1] * clearG; b += tb * kb * sunE[2] * clearB
          }
        }
      }
      // one lamp, chosen among four candidates by how much light it could send here
      if (total && !metal && px > -2 && px < 31 && pz < 1 && pz > -35 && py < 9) {
        const near = lampsAt(px + gx * 0.05, py + gy * 0.05, pz + gz * 0.05), m = near.ids.length; let W = 0, best = -1, bx = 0, by = 0, bz = 0
        for (let n = 0; n < 4 && m; n++) {
          const q = rnd() * near.sum[m - 1]; let lo = 0, hi = m - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (near.sum[k] < q) lo = k + 1; else hi = k }
          const pr = (near.sum[lo] - (lo ? near.sum[lo - 1] : 0)) / near.sum[m - 1], id = near.ids[lo]
          const j = lights[id] * 9, s = Math.sqrt(rnd()), u = s * (1 - rnd()), v = s - u, lx = T[j] + T[j + 3] * u + T[j + 6] * v - o1x, ly = T[j + 1] + T[j + 4] * u + T[j + 7] * v - o1y, lz = T[j + 2] + T[j + 5] * u + T[j + 8] * v - o1z
          const l2 = lx * lx + ly * ly + lz * lz, c = nx * lx + ny * ly + nz * lz; if (c <= 0 || gx * lx + gy * ly + gz * lz <= 0) continue
          const cl = -(LN[id * 3] * lx + LN[id * 3 + 1] * ly + LN[id * 3 + 2] * lz); if (cl <= 0) continue
          const k = c * cl * LA[id] / (l2 * l2 + 1e-3) / pr; W += k; if (rnd() * W < k) { best = id; bx = lx; by = ly; bz = lz }
        }
        if (best >= 0) {
          const l = Math.sqrt(bx * bx + by * by + bz * bz); clearR = clearG = clearB = 1
          if (!cast(o1x, o1y, o1z, bx / l, by / l, bz / l, l - 4e-3, true)) { const e = glow[ID[lights[best]]], k = Math.min(W / 4 / PI, 1.5); r += tr * cr * e[0] * k * clearR; g += tg * cg * e[1] * k * clearG; b += tb * cb * e[2] * k * clearB }
        }
      }
      // where the light goes on: mirrored by a tiny facet, or spread out
      const p1 = rnd() * 2 * PI, q2 = rnd(), ch = Math.sqrt((1 - q2) / (1 + (a2 - 1) * q2)), sh = Math.sqrt(1 - ch * ch)
      const sg = nz >= 0 ? 1 : -1, aa = -1 / (sg + nz), bb = nx * ny * aa, tx = 1 + sg * nx * nx * aa, ty = sg * bb, tz = -sg * nx, ux = bb, uy = sg + ny * ny * aa, uz = -ny
      const hx = nx * ch + (tx * Math.cos(p1) + ux * Math.sin(p1)) * sh, hy = ny * ch + (ty * Math.cos(p1) + uy * Math.sin(p1)) * sh, hz = nz * ch + (tz * Math.cos(p1) + uz * Math.sin(p1)) * sh, vh = Math.max(1e-4, -(dx * hx + dy * hy + dz * hz)), F5 = (1 - vh) ** 5
      const Fd = 0.04 + (Math.max(1 - rough, 0.04) - 0.04) * F5, pick1 = metal ? 1 : Math.max(0.08, Math.min(0.9, Fd))
      if (rnd() < pick1) {
        dx += 2 * vh * hx; dy += 2 * vh * hy; dz += 2 * vh * hz; const c = nx * dx + ny * dy + nz * dz; if (c <= 0 || gx * dx + gy * dy + gz * dz <= 0) break
        const G = (x) => 2 * x / (x + Math.sqrt(a2 + (1 - a2) * x * x)), k = Math.min(4, G(c) * G(nv) * vh / (Math.max(0.02, ch) * nv))
        if (metal) { tr *= (f0r + (1 - f0r) * F5) * k; tg *= (f0g + (1 - f0g) * F5) * k; tb *= (f0b + (1 - f0b) * F5) * k } else { const s = Fd / pick1 * k; tr *= s; tg *= s; tb *= s }
        ox = o1x; oy = o1y; oz = o1z; sharp = true
      } else {
        const back = pass && rnd() < pass / (1 + pass), s = back ? -1 : 1, k = (1 - Fd) / (1 - pick1) * (1 + (pass || 0))
        const a = rnd() * 2 * PI, e = rnd(), q = Math.sqrt(e), c = Math.sqrt(1 - e); const x = Math.cos(a) * q, y = Math.sin(a) * q
        dx = (tx * x + ux * y + nx * c) * s; dy = (ty * x + uy * y + ny * c) * s; dz = (tz * x + uz * y + nz * c) * s
        if (!back && gx * dx + gy * dy + gz * dz <= 0) break
        tr *= cr * k; tg *= cg * k; tb *= cb * k; ox = px + gx * 1.5e-3 * s; oy = py + gy * 1.5e-3 * s; oz = pz + gz * 1.5e-3 * s; sharp = false
      }
      if (depth > 2) { const q = Math.min(0.95, Math.max(tr, tg, tb)); if (rnd() > q) break; tr /= q; tg /= q; tb /= q }
      first2 = false
    }
    out[0] = r; out[1] = g; out[2] = b
  }
  /** Sunlight scattered by haze on the way from o to the first hit. */
  const haze = (ox, oy, oz, dx, dy, dz, t, dens) => {
    t = Math.min(t, 60); const q = t * rnd(), g = 0.72, mu = dx * sun[0] + dy * sun[1] + dz * sun[2], ph = 1 / (4 * PI) * ((1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5 * 0.75 + 0.25)
    clearR = 1; return cast(ox + dx * q, oy + dy * q, oz + dz * q, sun[0], sun[1], sun[2], 1e9, true) ? 0 : dens * t * ph * Math.exp(-q * dens) * clearR
  }
  /** Light of every lamp seen from a point, handed over one by one with its direction (for the bake). */
  const lampsTo = (x, y, z, give) => {
    for (const i of lampsAt(x, y, z).ids) {
      const o = lights[i] * 9, dx = T[o] + (T[o + 3] + T[o + 6]) / 3 - x, dy = T[o + 1] + (T[o + 4] + T[o + 7]) / 3 - y, dz = T[o + 2] + (T[o + 5] + T[o + 8]) / 3 - z, l2 = dx * dx + dy * dy + dz * dz, l = Math.sqrt(l2), c = -(LN[i * 3] * dx + LN[i * 3 + 1] * dy + LN[i * 3 + 2] * dz) / l
      if (c <= 0) continue; clearR = clearG = clearB = 1; if (cast(x, y, z, dx / l, dy / l, dz / l, l - 0.01, true)) continue
      const e = glow[ID[lights[i]]], k = LA[i] * c / (l2 + 0.15) * (opt.boost ? opt.boost(T[o], T[o + 2]) : 1); give(dx / l, dy / l, dz / l, e[0] * k * clearR, e[1] * k * clearG, e[2] * k * clearB)
    }
  }
  return { radiance, haze, rnd, lampsTo, seed: (n) => { seed = Math.imul(n + 1, 2654435761) | 0 } }
}
