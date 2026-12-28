/** Blue sheet roofs, the hanging skirts with their white fretwork, gutters, trusses and the signboard. */
import type { Kit, Site } from '../kit'
import { BRIDGE, LODGING, KITCHEN, MARRIAGE, PASSAGE, ROOF, FOODING } from '../layout'
import { M } from '../materials'
import { box, lace, pipe, quad, rod, tintQuad, write, type P, O } from './common'

const R = ROOF, G = R.gable, H = R.high
const line = (pts: [number, number][], n: number) => {
  let i = 1
  while (i < pts.length - 1 && n > pts[i][0]) i++
  const [a, ha] = pts[i - 1], [b, hb] = pts[i]
  return ha + (hb - ha) * (n - a) / (b - a)
}
/** Height of the roof edge along the road front, and of the lower edge of the skirt. */
const TOP: [number, number][] = [[0, R.laneEave], [G.n0, R.foodingInner], [G.peakN, G.peak], [G.n1, MARRIAGE.roofHigh], [MARRIAGE.n1, MARRIAGE.roofLow]]
const BOTTOM: [number, number][] = [[0, 2.72], [7.0, 2.72], [G.peakN, 3.6], [15.0, 2.72], [MARRIAGE.n1, 2.72]]

/** A skirt along the line e0 → e1 at the roof edge: top points t, bottom points b, both listed from left to right seen from outside. */
function skirt(k: Kit, t0: P, t1: P, b0: P, b1: P, out: [number, number]) {
  const len = Math.hypot(t1[0] - t0[0], t1[1] - t0[1])
  quad(k, O.blueSheet, [b0, b1, t1, t0], [[0, b0[2]], [len, b1[2]], [len, t1[2]], [0, t0[2]]])
  const d = (p: P, o: number, h = 0): P => [p[0] - out[0] * o, p[1] - out[1] * o, p[2] + h]
  quad(k, M.greySheet, [d(b0, 0.025), d(b1, 0.025), d(t1, 0.025), d(t0, 0.025)], [[0, b0[2]], [len, b1[2]], [len, t1[2]], [0, t0[2]]])
  const l = R.lace
  quad(k, lace, [d(b0, -0.008, 0.02), d(b1, -0.008, 0.02), d(b1, -0.008, -l), d(b0, -0.008, -l)], [[0, 0], [len, 0], [len, l + 0.02], [0, l + 0.02]])
}
/** A roof sheet with its grey underside, low edge first (c0, c1), then the high edge (c2, c3). */
function slope(k: Kit, c: [P, P, P, P], mat = O.blueSheet) {
  k.panel(mat, c)
  k.panel(M.greySheet, c.map(([x, n, h]) => [x, n, h - 0.03]) as P[])
}

function front(k: Kit) {
  const ns = [-0.02, 7.0, 7.4, G.peakN, G.n1, 15.0, MARRIAGE.n1 + 0.1].sort((a, b) => a - b)
  for (let i = 1; i < ns.length; i++) {
    const a = ns[i - 1], b = ns[i]
    // left of the reader is the larger n
    const t0: P = [-0.1, b, line(TOP, b)], t1: P = [-0.1, a, line(TOP, a)]
    const b0: P = [-0.34, i === ns.length - 1 ? b + 0.24 : b, line(BOTTOM, b)], b1: P = [-0.34, i === 1 ? -0.34 : a, line(BOTTOM, a)]
    skirt(k, t0, t1, b0, b1, [-1, 0])
    rod(k, 'blue', t0, t1, 0.045, 5)
  }
}

function sides(k: Kit) {
  // lane
  const e = R.laneEave + 0.01
  skirt(k, [-0.1, -0.1, e], [28.8, -0.1, e], [-0.34, -0.34, 2.72], [28.8, -0.34, 2.72], [0, -1])
  pipe(k, 'pipe', [[-0.12, -0.16, e + 0.02], [28.8, -0.16, e + 0.02]], 0.07)
  // garden end of the marriage roof
  const g = MARRIAGE.roofLow, n = MARRIAGE.n1 + 0.1
  skirt(k, [MARRIAGE.x1, n, g], [-0.1, n, g], [MARRIAGE.x1, n + 0.24, 2.72], [-0.34, n + 0.24, 2.72], [0, 1])
  // Down pipes, as in the photos: the garden gutter runs past the road corner, turns down, crosses before the blue sheet and drops to the yellow pipe on the pillar
  const r = 0.065, q = n + 0.06
  pipe(k, 'pipe', [[MARRIAGE.x1, q, g + 0.02], [-0.48, q, g], [-0.48, q, g - 0.28], [-0.48, 23.02, g - 0.33], [-0.48, 23.02, 2.42], [-0.29, 23.4, 2.24], [-0.29, 23.4, 2.0]], r)
  const foot = (x: number, n: number, dx: number, dn: number) => pipe(k, 'yellow', [[x, n, 2.08], [x, n, 0.12], [x + dx, n + dn, 0.08]], r * 1.12)
  foot(-0.29, 23.4, -0.2, 0)
  for (const x of [0.5, 8.45, 18.25, 25.45]) {
    pipe(k, 'pipe', [[x, -0.17, e + 0.02], [x, -0.2, e - 0.1], [x, -0.44, 2.7], [x, -0.44, 2.42], [x, -0.24, 2.24], [x, -0.24, 2.0]], r)
    foot(x, -0.24, 0, -0.2)
  }
}

function sheets(k: Kit) {
  const l = R.laneEave, f = R.foodingInner
  slope(k, [[-0.1, -0.1, l], [28.8, -0.1, l], [28.8, FOODING.n1, f], [-0.1, FOODING.n1, f]])
  slope(k, [[H.x1, FOODING.n1, f], [28.8, FOODING.n1, f], [28.8, FOODING.deepN, f + 0.03], [H.x1, FOODING.deepN, f + 0.03]])
  // gable over the tiled walk
  slope(k, [[G.x1, G.n0, f], [-0.1, G.n0, f], [-0.1, G.peakN, G.peak], [G.x1, G.peakN, G.peak]])
  slope(k, [[-0.1, G.n1, MARRIAGE.roofHigh], [G.x1, G.n1, MARRIAGE.roofHigh], [G.x1, G.peakN, G.peak], [-0.1, G.peakN, G.peak]])
  rod(k, 'blue', [-0.12, G.peakN, G.peak + 0.02], [G.x1, G.peakN, G.peak + 0.02], 0.07, 5)
  // marriage hall
  const m = MARRIAGE
  slope(k, [[m.x1, m.n1 + 0.1, m.roofLow], [-0.1, m.n1 + 0.1, m.roofLow], [-0.1, m.n0, m.roofHigh], [m.x1, m.n0, m.roofHigh]])
  // kitchen shed with its two skylights
  const c = KITCHEN
  slope(k, [[28.8, c.n1 + 0.1, c.roofLow], [c.x0, c.n1 + 0.1, c.roofLow], [c.x0, c.n0, c.roofHigh], [28.8, c.n0, c.roofHigh]], M.oldBlueSheet)
  const kh = (n: number) => c.roofHigh - (c.roofHigh - c.roofLow) * (n - c.n0) / (c.n1 + 0.1 - c.n0)
  for (const x of [21, 25]) for (const [o, p, q] of [[0.012, x, x + 1], [-0.045, x + 1, x]]) {
    const at4: [P, P, P, P] = [[p, 13.2, kh(13.2) + o], [q, 13.2, kh(13.2) + o], [q, 11.6, kh(11.6) + o], [p, 11.6, kh(11.6) + o]]
    tintQuad(k, 'frost', at4)
  }
  for (const x of [19, 22.2, 25.4, 28.4]) { rod(k, 'steel', [x, c.n0, c.roofHigh - 0.12], [x, c.n1, c.roofLow - 0.08], 0.035); rod(k, 'steel', [x, c.n0, c.roofHigh - 0.45], [x, c.n1, c.roofLow - 0.08], 0.025) }
}

/** Yellow trusses and grey purlins under the marriage roof. */
function trusses(k: Kit) {
  const m = MARRIAGE
  const h = (n: number) => m.roofHigh - (m.roofHigh - m.roofLow) * (n - m.n0) / (m.n1 + 0.1 - m.n0) - 0.09
  for (let n = m.n0 + 0.5; n < m.n1; n += 1.35) rod(k, 'steel', [-0.05, n, h(n)], [m.x1, n, h(n)], 0.028)
  for (const x of [0.3, 4.8, 9.3]) {
    rod(k, 'truss', [x, m.n0, h(m.n0) - 0.06], [x, m.n1, h(m.n1) - 0.06], 0.035)
    rod(k, 'truss', [x, m.n0, h(m.n0) - 0.48], [x, m.n1, h(m.n1) - 0.34], 0.03)
    const steps = 9
    for (let i = 0; i < steps; i++) {
      const a = m.n0 + (m.n1 - m.n0) * i / steps, b = m.n0 + (m.n1 - m.n0) * (i + 0.5) / steps, d = m.n0 + (m.n1 - m.n0) * (i + 1) / steps
      rod(k, 'truss', [x, a, h(a) - 0.47 + 0.14 * i / steps], [x, b, h(b) - 0.06], 0.014, 3)
      rod(k, 'truss', [x, b, h(b) - 0.06], [x, d, h(d) - 0.47 + 0.14 * (i + 1) / steps], 0.014, 3)
    }
  }
  for (const n of [m.n0 + 0.2, 19.2, m.n1 - 0.1]) rod(k, 'truss', [0.3, n, h(n) - 0.12], [9.3, n, h(n) - 0.12], 0.035)
}

/** The high roof on posts over the reception. */
function high(k: Kit) {
  const mid = (H.n0 + H.n1) / 2, x0 = H.x0 - 0.25, x1 = H.x1 + 0.25
  slope(k, [[x1, H.n0 - 0.25, H.eave - 0.11], [x0, H.n0 - 0.25, H.eave - 0.11], [x0, mid, H.peak], [x1, mid, H.peak]])
  slope(k, [[x0, H.n1 + 0.25, H.eave - 0.11], [x1, H.n1 + 0.25, H.eave - 0.11], [x1, mid, H.peak], [x0, mid, H.peak]])
  rod(k, 'blue', [x0, mid, H.peak + 0.03], [x1, mid, H.peak + 0.03], 0.08, 5)
  for (const x of [H.x0, H.x1]) {
    const uv = (p: P): [number, number] => [p[1], p[2]]
    const end: [P, P, P, P] = [[x, H.n1, H.eave], [x, H.n0, H.eave], [x, mid, H.peak - 0.04], [x, mid, H.peak - 0.04]]
    quad(k, O.blueSheet, end, end.map(uv))
    rod(k, 'blue', [x - 0.02, H.n0 - 0.25, H.eave - 0.11], [x - 0.02, mid, H.peak], 0.05)
    rod(k, 'blue', [x - 0.02, H.n1 + 0.25, H.eave - 0.11], [x - 0.02, mid, H.peak], 0.05)
  }
  // cladding on the front, down to the flat roof
  const f: [P, P, P, P] = [[H.x0, H.n1, 4.6], [H.x0, H.n0, 4.6], [H.x0, H.n0, H.eave], [H.x0, H.n1, H.eave]]
  quad(k, O.blueSheet, f, f.map((p) => [-p[1], p[2]]))
  quad(k, M.greySheet, f.map(([x, n, h]) => [x + 0.03, n, h]) as [P, P, P, P], f.map((p) => [-p[1], p[2]]))
  // short skirts with fretwork on the long sides
  skirt(k, [x0, H.n0 - 0.24, H.eave - 0.11], [x1, H.n0 - 0.24, H.eave - 0.11], [x0, H.n0 - 0.3, H.eave - 0.45], [x1, H.n0 - 0.3, H.eave - 0.45], [0, -1])
  skirt(k, [x1, H.n1 + 0.24, H.eave - 0.11], [x0, H.n1 + 0.24, H.eave - 0.11], [x1, H.n1 + 0.3, H.eave - 0.45], [x0, H.n1 + 0.3, H.eave - 0.45], [0, 1])
  // posts and steelwork
  for (let i = 0; i <= 4; i++) {
    const x = H.x0 + 0.12 + (H.x1 - H.x0 - 0.24) * i / 4
    for (const n of [H.n0 + 0.15, H.n1 - 0.15]) rod(k, 'steel', [x, n, 4.55], [x, n, H.eave], 0.05, 6)
    rod(k, 'steel', [x, H.n0, H.eave - 0.05], [x, H.n1, H.eave - 0.05], 0.035)
    rod(k, 'steel', [x, mid, H.eave - 0.05], [x, mid, H.peak - 0.05], 0.03)
    for (const n of [H.n0, H.n1]) rod(k, 'steel', [x, n, H.eave - 0.05], [x, mid, H.peak - 0.07], 0.03)
  }
  for (const n of [H.n0 + 0.15, H.n1 - 0.15]) rod(k, 'steel', [H.x0, n, H.eave - 0.05], [H.x1, n, H.eave - 0.05], 0.045)
}

/** High steel-blue roof over the passage with the stair. */
function passage(k: Kit) {
  const p = PASSAGE, hi = p.roof + 0.2, lo = p.roof - 0.1
  slope(k, [[p.x1 + 0.2, p.n1, lo], [p.x0, p.n1, lo], [p.x0, p.n0 - 0.2, hi], [p.x1 + 0.2, p.n0 - 0.2, hi]])
  for (let x = p.x0 + 0.1; x <= p.x1; x += (p.x1 - p.x0 - 0.2) / 4) {
    rod(k, 'skyBlue', [x, p.n0, hi - 0.1], [x, p.n1, lo - 0.08], 0.035)
    rod(k, 'skyBlue', [x, p.n0, hi - 0.6], [x, p.n1, lo - 0.08], 0.025)
    rod(k, 'skyBlue', [x, p.n0, 4.55], [x, p.n0, hi - 0.1], 0.04, 5)
    rod(k, 'skyBlue', [x, p.n1 + 0.08, x < LODGING.x0 || x > LODGING.x1 ? 0 : x < BRIDGE.x1 ? BRIDGE.top : BRIDGE.wall], [x, p.n1 + 0.08, lo - 0.08], 0.04, 5)
  }
  for (const [n, h] of [[p.n0, hi - 0.6], [p.n1 - 0.05, lo - 0.1]]) rod(k, 'skyBlue', [p.x0, n, h], [p.x1, n, h], 0.035)
  const x = p.x1 + 0.2
  skirt(k, [x, p.n0 - 0.2, hi], [x, p.n1, lo], [x + 0.08, p.n0 - 0.2, hi - 0.55], [x + 0.08, p.n1, lo - 0.55], [1, 0])
  box(k, 'pipe', p.x0, p.x1, p.n1 - 0.09, p.n1 - 0.01, lo - 0.16, lo - 0.06)
}

function sign(k: Kit) {
  const w = 2.7, h = w * 420 / 1024, top = 5.2, x = -0.42, n = G.peakN
  box(k, 'white', x + 0.005, x + 0.06, n - w / 2, n + w / 2, top - h, top)
  write(k, 'sign', [[x, n + w / 2, top], [x, n - w / 2, top], [x, n - w / 2, top - h], [x, n + w / 2, top - h]])
  for (const d of [-0.9, 0.9]) rod(k, 'steel', [x + 0.05, n + d, top - h / 2], [-0.1, n + d, top - h / 2], 0.03)
}

export function roofs(s: Site) {
  const k = s.roof
  front(k); sides(k); sheets(k); trusses(k); high(k); passage(k); sign(k)
}
