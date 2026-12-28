/** Gate line on the road, lane wall, back walls, garden end wall and the grey sheet cladding above some of them. */
import * as THREE from 'three'
import type { Kit, Site } from '../kit'
import { BAYS, LANE_GATE, LANE_PILLARS, PILLARS } from '../layout'
import { M } from '../materials'
import { box, quad, rod, tint, write, type P, O } from './common'

/** Upright rust bars from h0 to h1 along a straight line, with arrow tips when wanted. */
export function bars(k: Kit, x0: number, n0: number, x1: number, n1: number, h0: number, h1: number, step: number, tips = false, rails: number[] = [h1 - 0.08]) {
  const len = Math.hypot(x1 - x0, n1 - n0), count = Math.max(1, Math.round(len / step))
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count, x = x0 + (x1 - x0) * t, n = n0 + (n1 - n0) * t
    rod(k, 'bar', [x, n, h0], [x, n, h1], 0.011)
    if (tips) tint(k, 'bar', new THREE.ConeGeometry(0.028, 0.1, 4).translate(x, h1 + 0.05, -n))
  }
  for (const h of rails) rod(k, 'bar', [x0, n0, h], [x1, n1, h], 0.014)
}

/** Red sheet gate across n0..n1 at x (road line). */
function gate(k: Kit, x: number, n0: number, n1: number, open: boolean, top = 1.75) {
  const low = open ? 0.45 : 0.07, mid = (n0 + n1) / 2
  for (const [a, b] of [[n0 + 0.01, mid - 0.008], [mid + 0.008, n1 - 0.01]]) {
    box(k, 'gate', x - 0.03, x - 0.006, a, b, low, top)
    box(k, 'gateDark', x - 0.006, x + 0.018, a, b, low, top)
    // seams on the road side, the square frame grid inside
    for (const t of [0.01, 0.5, 0.99]) box(k, 'gateDark', x - 0.038, x - 0.03, a + (b - a) * t - 0.012, a + (b - a) * t + 0.012, low, top)
    for (let i = 0; i <= 4; i++) box(k, 'gateDark', x + 0.018, x + 0.034, a + (b - a - 0.035) * i / 4, a + (b - a - 0.035) * i / 4 + 0.035, low, top)
    for (const h of [low, 0.6, 1.15, top - 0.04]) box(k, 'gateDark', x + 0.018, x + 0.04, a, b, Math.max(low, h), Math.max(low, h) + 0.035)
    box(k, 'gateDark', x - 0.042, x - 0.03, a, b, top - 0.035, top)
  }
  bars(k, x - 0.006, n0, x - 0.006, n1, top, 2.14, 0.125, true, [2.06])
  if (open) bars(k, x - 0.006, n0, x - 0.006, n1, 0.06, low, 0.125, false, [0.09])
  box(k, 'dark', x - 0.055, x - 0.038, mid - 0.03, mid + 0.03, 0.95, 1.05)
}

/** Road pillar: yellow to the road, pink with a yellow edge inside, grey base. */
function pillar(k: Kit, n: number, top: number) {
  k.box(O.yellow, -0.22, 0, n - 0.225, n + 0.225, 0.22, top)
  k.box(O.pink, 0, 0.2, n - 0.12, n + 0.225, 0.22, top)
  k.box(O.yellow, 0, 0.2, n - 0.225, n - 0.12, 0.22, top)
  box(k, 'greyPlinth', -0.232, 0.212, n - 0.235, n + 0.235, 0, 0.22)
  k.block(-0.22, 0.2, n - 0.225, n + 0.225)
}

function road(k: Kit) {
  PILLARS.forEach((n, i) => { if (i > 0) pillar(k, n, i % 3 === 2 ? 2.36 : 2.24) })
  // the double pillar at the marriage roof end
  pillar(k, 23.95, 2.24)
  // corner pillar, shared with the lane wall
  k.box(O.yellow, -0.22, 0.34, -0.17, 0.425, 0.28, 2.75)
  box(k, 'rose', -0.228, 0.348, -0.178, 0.433, 0, 0.28)
  k.block(-0.22, 0.34, -0.17, 0.425)
  BAYS.forEach((kind, i) => {
    let a = PILLARS[i] + 0.225
    const b = PILLARS[i + 1] - 0.225
    if (i === 8) a = 24.175
    if (kind === 'wall') {
      k.wallN(O.yellow, O.pink, a, b, -0.01, 0.2, 0, 1.7)
      bars(k, 0, a, 0, b, 1.7, 2.14, 0.14, true, [2.06])
      return
    }
    if (i === 0) {
      // small gate at the lane corner stands open: the way to the parking ground
      for (const n of [a, b]) {
        const s = n === a ? 1 : -1, l = (b - a) / 2
        box(k, 'gate', 0, l, n, n + s * 0.024, 0.45, 1.65); box(k, 'gateDark', 0, l, n + s * 0.024, n + s * 0.045, 0.45, 1.65)
        for (let j = 0; j <= 4; j++) rod(k, 'bar', [l * j / 4, n + s * 0.02, 0.06], [l * j / 4, n + s * 0.02, 2.14], 0.011)
        k.block(0, l, n, n + s * 0.05)
      }
      return
    }
    k.block(-0.05, 0.05, a, b)
    if (kind === 'smallgate') { gate(k, 0, a, b, true, 1.65); return }
    gate(k, 0, a, b, i <= 3 || i >= 8)
    // writing on the road face; the reader's left is towards the garden
    const w = Math.min(1.45, b - a - 0.5), noted = i === 4 || i === 7
    const c = (a + b) / 2 + (noted ? 0.36 : 0), h = 1.64, x = -0.046
    write(k, 'gate', [[x, c + w / 2, h], [x, c - w / 2, h], [x, c - w / 2, h - w * 340 / 640], [x, c + w / 2, h - w * 340 / 640]])
    if (noted) { const l = c - w / 2 - 0.02, v = Math.min(0.85, l - a - 0.04); write(k, 'note', [[x, l, 1.56], [x, l - v, 1.56], [x, l - v, 1.56 - v * 200 / 384], [x, l, 1.56 - v * 200 / 384]]) }
  })
  for (const i of [3, 5, 8]) { const n = PILLARS[i]; write(k, 'pillar', [[-0.226, n + 0.2, 1.42], [-0.226, n - 0.2, 1.42], [-0.226, n - 0.2, 1.36], [-0.226, n + 0.2, 1.36]]) }
  // small planters at some pillar feet
  for (const n of [6.6, 13.4, 16.8, 23.7]) {
    box(k, 'kerb', -0.75, -0.232, n - 0.35, n + 0.35, -0.01, 0.13)
    box(k, 'drain', -0.69, -0.29, n - 0.29, n + 0.29, 0.13, 0.145)
    for (let j = 0; j < 9; j++) { const a = j * 2.4, len = n === 13.4 || n === 16.8 ? 0.34 : 0.14; rod(k, j % 2 ? 'leaf' : 'leafDark', [-0.49, n, 0.14], [-0.49 + Math.cos(a) * len * 0.8, n + Math.sin(a) * len, 0.22 + len * 0.6], 0.025, 3, 0.002) }
    k.block(-0.75, -0.23, n - 0.35, n + 0.35)
  }
}

function lane(k: Kit) {
  const g0 = LANE_PILLARS[LANE_GATE], g1 = LANE_PILLARS[LANE_GATE + 1]
  k.wallX(O.yellow, M.coral, 0.34, 28.6, 0, 0.24, 0, 1.5, [{ a: g0, b: g1, h0: 0, h1: 1.5 }])
  LANE_PILLARS.forEach((x, i) => {
    if (i === 0) return
    k.box(O.yellow, x - 0.17, x + 0.17, -0.17, 0.165, 0.28, 2.75)
    box(k, 'rose', x - 0.178, x + 0.178, -0.178, -0.05, 0, 0.28)
    box(k, 'greyPlinth', x - 0.178, x + 0.178, -0.05, 0.173, 0, 0.28)
    k.block(x - 0.17, x + 0.17, -0.17, 0.17)
  })
  for (let i = 0; i < LANE_PILLARS.length - 1; i++) {
    const a = i === 0 ? 0.34 : LANE_PILLARS[i] + 0.17, b = LANE_PILLARS[i + 1] - 0.17
    if (i === LANE_GATE) {
      for (const [p, q] of [[a, (a + b) / 2 - 0.008], [(a + b) / 2 + 0.008, b]]) {
        box(k, 'gate', p, q, -0.03, 0.02, 0.4, 1.75)
        for (const h of [0.42, 1.05, 1.71]) box(k, 'gateDark', p, q, -0.042, 0.032, h, h + 0.04)
      }
      bars(k, a, 0, b, 0, 1.75, 2.3, 0.12, true, [2.18])
      bars(k, a, 0, b, 0, 0.03, 0.4, 0.12, false, [0.06])
      box(k, 'dark', (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, -0.06, -0.042, 1.12, 1.17)
      k.block(a, b, -0.06, 0.06)
      continue
    }
    box(k, 'rose', a, b, -0.128, -0.119, 0, 0.28)
    box(k, 'greyPlinth', a, b, 0.119, 0.128, 0, 0.28)
    bars(k, a, -0.02, b, -0.02, 1.5, 2.66, 0.14, false, [1.56, 2.32])
  }
  // notice painted on the wall
  for (const x of [3.0, 9.6]) write(k, 'pillar', [[x, -0.126, 1.4], [x + 0.6, -0.126, 1.4], [x + 0.6, -0.126, 1.305], [x, -0.126, 1.305]])
}

/** Ribbed grey cladding on a straight line, from h0 up to the heights top0 / top1, with steel rails and pale window panels. */
function cladding(k: Kit, a: [number, number], b: [number, number], h0: number, top0: number, top1: number, windows: [number, number][] = []) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, un = (b[1] - a[1]) / len
  const p = (t: number, h: number, o = 0): P => [a[0] + ux * t - un * o, a[1] + un * t + ux * o, h]
  quad(k, M.greySheet, [p(0, h0), p(len, h0), p(len, top1), p(0, top0)], [[0, h0], [len, h0], [len, top1], [0, top0]])
  for (const h of [h0 + 0.02, h0 + 0.55, h0 + 1.15]) if (h < Math.min(top0, top1)) for (const o of [-0.035, 0.035]) rod(k, 'steel', p(0, h, o), p(len, h, o), 0.02)
  for (let t = 0; t <= len + 0.01; t += len / Math.ceil(len / 2.2)) rod(k, 'steel', p(t, h0), p(t, top0 + (top1 - top0) * t / len - 0.02), 0.025)
  for (const [t0, t1] of windows) for (const o of [-0.015, 0.015]) {
    { const u = p(t0, 2.2, o - 0.008), v = p(t1, 3.15, o + 0.008); box(k, 'frost', u[0], v[0], u[1], v[1], 2.2, 3.15) }
    for (let t = t0; t <= t1 + 0.01; t += (t1 - t0) / 4) rod(k, 'steel', p(t, 2.2, o * 1.6), p(t, 3.15, o * 1.6), 0.012, 3)
    for (const h of [2.2, 2.68, 3.15]) rod(k, 'steel', p(t0, h, o * 1.6), p(t1, h, o * 1.6), 0.012, 3)
  }
}

function back(s: Site) {
  const k = s.base
  // behind the fooding area and the kitchen
  k.wallN(M.coral, M.coral, 0.17, 14.9, 28.7, 0.2, 0, 1.6)
  box(k, 'greyPlinth', 28.592, 28.6, 0.17, 14.8, 0, 0.25)
  bars(k, 28.7, 0.2, 28.7, 10.4, 1.6, 2.7, 0.16, false, [1.95, 2.3, 2.66])
  for (const n of [2.6, 5.2, 7.8, 10.4]) k.box(O.yellow, 28.57, 28.83, n - 0.13, n + 0.13, 1.6, 2.75)
  cladding(s.roof, [28.7, 0], [28.7, 7.4], 2.72, 3.68, 4.66)
  cladding(s.roof, [28.7, 7.4], [28.7, 10.4], 2.72, 4.66, 4.68)
  cladding(s.roof, [28.7, 10.4], [28.7, 14.8], 1.61, 4.66, 3.7)
  // kitchen side and the little return beside the stair passage
  k.wallX(M.coral, M.coral, 18.8, 28.6, 14.8, 0.2, 0, 1.6)
  box(k, 'greyPlinth', 18.8, 28.6, 14.692, 14.7, 0, 0.25)
  cladding(s.roof, [28.7, 14.8], [18.7, 14.8], 1.61, 3.68, 3.68, [[1.2, 3.6], [6, 8.6]])
  k.wallN(M.coral, M.coral, 14.7, 17.1, 18.7, 0.2, 0, 1.6)
  cladding(s.roof, [18.7, 14.8], [18.7, 17.1], 1.61, 3.68, 3.68)
  // old brick wall behind the lodging
  k.wallN(O.brick, O.brick, 17.1, 34, 18.7, 0.22, 0, 1.9)
  k.box(O.cement, 18.57, 18.83, 17.1, 34, 1.9, 1.96)
}

function gardenEnd(k: Kit) {
  k.wallX(O.pink, O.cement, 0.2, 18.7, 34, 0.2, 0, 1.7, [{ a: 13, b: 14.2, h0: 0, h1: 1.7 }])
  box(k, 'greyPlinth', 0.2, 13, 33.89, 33.9, 0, 0.3); box(k, 'greyPlinth', 14.2, 18.6, 33.89, 33.9, 0, 0.3)
  const posts = [2.4, 4.8, 7.2, 9.6, 11.6, 12.85, 14.35, 16.5, 18.55]
  posts.forEach((x) => {
    k.box(O.pink, x - 0.15, x + 0.09, 33.8, 34.14, 0.3, 2.5)
    k.box(O.yellow, x + 0.09, x + 0.16, 33.8, 34.14, 0.3, 2.5)
    box(k, 'greyPlinth', x - 0.16, x + 0.17, 33.79, 34.15, 0, 0.3)
    k.block(x - 0.15, x + 0.16, 33.8, 34.14)
  })
  const edges = [0.2, ...posts]
  for (let i = 0; i < edges.length - 1; i++) if (edges[i] !== 12.85) bars(k, edges[i] + 0.16, 34, edges[i + 1] - 0.15, 34, 1.7, 2.3, 0.14)
  // the small gate with its yellow lintel
  box(k, 'gateDark', 13.0, 14.2, 33.98, 34.02, 0.35, 1.95)
  for (let x = 13.05; x < 14.2; x += 0.22) box(k, 'gate', x, x + 0.04, 33.96, 33.98, 0.35, 1.95)
  for (const h of [0.35, 0.9, 1.45, 1.91]) box(k, 'gate', 13, 14.2, 33.95, 33.98, h, h + 0.05)
  bars(k, 13, 34, 14.2, 34, 0.04, 0.35, 0.12, false, [0.06])
  k.box(M.yellowTrim, 12.7, 14.5, 33.55, 34.2, 2.12, 2.3)
  box(k, 'green', 12.75, 14.45, 33.6, 34.15, 2.095, 2.119)
  bars(k, 13, 34, 14.2, 34, 2.3, 2.75, 0.14)
  k.block(13, 14.2, 33.9, 34.1)
}

export function boundary(s: Site) {
  road(s.base); lane(s.base); back(s); gardenEnd(s.base)
}
