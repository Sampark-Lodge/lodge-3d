/** The two-storey lodging building: a closed shell with its windows, parapet, pipes and doors. */
import type { Kit, Site } from '../kit'
import { BRIDGE, LODGING as L } from '../layout'
import { M } from '../materials'
import { box, rod, O, type Colour, type P, pipe as tube } from './common'

type Face = 'w' | 'e' | 's' | 'n'
/** A point on a wall face: u runs along the wall (n on w/e, x on s/n), o stands out from it, h up. */
const on = (f: Face, at: number) => (u: number, o: number, h: number): P =>
  f === 'w' ? [at - o, u, h] : f === 'e' ? [at + o, u, h] : f === 's' ? [u, at - o, h] : [u, at + o, h]

interface Win { u: number; h: number; w: number; t: number; green?: boolean; grill?: number; chajja?: boolean }
function window(k: Kit, f: Face, plane: number, o: Win) {
  const p = on(f, plane), { u, h, w, t } = o, g = o.grill ?? 0.07
  const slab = (c: Colour | null, u0: number, u1: number, o0: number, o1: number, h0: number, h1: number) => {
    const a = p(u0, o0, h0), b = p(u1, o1, h1)
    if (c) box(k, c, a[0], b[0], a[1], b[1], h0, h1)
    else k.box(o.green ? M.yellowTrim : M.blueTrim, Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), h0, h1)
  }
  slab('glass', u - w / 2, u + w / 2, 0, 0.012, h, t)
  for (let i = 0; i <= 2; i++) slab('cream', u - w / 2 + (w - 0.05) * i / 2, u - w / 2 + (w - 0.05) * i / 2 + 0.05, 0.012, 0.03, h, t)
  // surround
  const d = Math.max(0.09, g + 0.03)
  slab(null, u - w / 2 - 0.12, u + w / 2 + 0.12, 0, d, h - 0.12, h)
  slab(null, u - w / 2 - 0.12, u + w / 2 + 0.12, 0, o.chajja === false ? d : d + 0.28, t, t + 0.13)
  if (g < 0.15) for (const s of [-1, 1]) slab(null, u + s * w / 2 - 0.04, u + s * w / 2 + 0.04, 0, d, h, t)
  // grill
  const c: Colour = o.green ? 'potPale' : 'skyBlue', step = 0.14
  for (let x = u - w / 2; x <= u + w / 2 + 0.01; x += w / Math.round(w / step)) rod(k, c, p(x, g, h), p(x, g, t), 0.011, 3)
  for (let y = h + 0.02; y <= t; y += (t - h - 0.04) / 3) rod(k, c, p(u - w / 2, g, y), p(u + w / 2, g, y), 0.012, 3)
  if (g >= 0.15) for (const s of [-1, 1]) for (let y = h + 0.02; y <= t; y += (t - h - 0.04) / 3) rod(k, c, p(u + s * w / 2, 0.01, y), p(u + s * w / 2, g, y), 0.012, 3)
}

export function lodging(s: Site) {
  const k = s.base
  const { x0, x1, n0, n1, greenTo: gt, roof, parapet, terrace: up } = L
  const over = 33.4, under = 3.0, lime = 5.95
  // the shell
  // stair half: one storey with an open roof that the bridge leads to; green on the passage and marriage side, pale on the alley
  const t = BRIDGE.top, w = BRIDGE.wall
  k.box(M.mint, x0, x1, n0, gt, 0, t - 0.06)
  k.box(O.paleMint, x0, x1, gt, up, 0, t - 0.06)
  k.box(O.paleMint, x1, x1 + 0.01, n0, gt, 0.3, w)
  k.box(M.cement, x0 + 0.16, x1 - 0.16, n0 + 0.16, up, t - 0.06, t)
  k.box(M.mint, x0, x0 + 0.16, n0, gt, t - 0.06, w)
  k.box(O.paleMint, x0, x0 + 0.16, gt, up, t - 0.06, w)
  k.box(O.paleMint, x1 - 0.16, x1, n0, up, t - 0.06, w)
  k.box(M.mint, BRIDGE.x1, x1 - 0.16, n0, n0 + 0.16, t - 0.06, w)
  box(k, 'yellow', x0 - 0.03, x0 + 0.19, n0, gt, w, w + 0.07)
  box(k, 'blue', x0 - 0.03, x0 + 0.19, gt, up, w, w + 0.07)
  box(k, 'blue', x1 - 0.19, x1 + 0.03, n0 - 0.03, up, w, w + 0.07)
  box(k, 'yellow', BRIDGE.x1, x1 - 0.19, n0 - 0.03, n0 + 0.19, w, w + 0.07)
  // way into the first floor (guessed, not photographed)
  box(k, 'blue', 10.0, 11.1, up - 0.03, up, t, t + 2.15)
  box(k, 'skyBlue', 10.08, 11.02, up - 0.05, up - 0.03, t + 0.03, t + 2.07)
  // garden half: two storeys
  k.box(O.paleMint, x0, x1, up, n1, 0, lime)
  k.box(O.paleMint, x0, x1, n1, over, under, lime)
  box(k, 'greyPlinth', x0 - 0.012, x1 + 0.012, n0 - 0.012, gt, 0, 0.3)
  box(k, 'kerb', x0 - 0.01, x1 + 0.01, gt, n1 + 0.01, 0, 0.28)
  k.block(x0, x1, n0, n1)
  // parapet in lime, a flat roof behind it, the blue lines
  k.box(M.lime, x0, x1, up, over, lime, roof)
  k.box(M.lime, x0, x0 + 0.16, up, over, roof, parapet)
  k.box(M.lime, x1 - 0.16, x1, up, over, roof, parapet)
  k.box(M.lime, x0 + 0.16, x1 - 0.16, up, up + 0.16, roof, parapet)
  k.box(M.lime, x0 + 0.16, x1 - 0.16, over - 0.16, over, roof, parapet)
  k.box(M.cement, x0 + 0.16, x1 - 0.16, up + 0.16, over - 0.16, roof, roof + 0.03)
  for (const h of [lime - 0.03, parapet]) {
    box(k, 'blue', x0 - 0.04, x0 + 0.17, up - 0.04, over + 0.04, h, h + 0.07)
    box(k, 'blue', x1 - 0.17, x1 + 0.04, up - 0.04, over + 0.04, h, h + 0.07)
    box(k, 'blue', x0 + 0.17, x1 - 0.17, up - 0.04, up + 0.17, h, h + 0.07)
    box(k, 'blue', x0 + 0.17, x1 - 0.17, over - 0.17, over + 0.04, h, h + 0.07)
  }
  for (let n = up + 0.7; n < over - 0.3; n += 1.25) for (const x of [x0 - 0.006, x1 - 0.004]) box(k, 'dark', x, x + 0.01, n, n + 0.09, 6.85, 7.35)
  for (let x = x0 + 0.7; x < x1 - 0.3; x += 1.25) for (const n of [up - 0.006, over - 0.004]) box(k, 'dark', x, x + 0.09, n, n + 0.01, 6.85, 7.35)
  // small water tank and the stair hut with its louvred window
  k.box(M.lime, x0, x0 + 2.6, up, up + 2.2, roof, roof + 1.9)
  box(k, 'blue', x0 - 0.05, x0 + 2.65, up - 0.05, up + 2.25, roof + 1.9, roof + 1.97)
  window(k, 'w', x0, { u: up + 1.1, h: 7.75, w: 1.1, t: 8.2 })
  box(k, 'dark', 15, 16, 29, 30, roof, roof + 0.9)

  // west face, towards the marriage hall (green) and the garden (pale)
  window(k, 'w', x0, { u: 20.2, h: 1.05, w: 2.3, t: 2.45, green: true, grill: 0.16 })
  window(k, 'w', x0, { u: 24.6, h: 1.0, w: 1.6, t: 2.4 })
  for (const u of [28.0, 29.6]) window(k, 'w', x0, { u, h: 2.0, w: 0.7, t: 2.35, grill: 0.05 })
  for (const u of [25.2, 28.0]) window(k, 'w', x0, { u, h: 4.0, w: 1.0, t: 5.3, grill: 0.14 })
  window(k, 'w', x0, { u: 31.6, h: 4.1, w: 0.55, t: 5.0 })
  const vent = (u: number, h: number) => { const a: P = [x0 - 0.012, u, h], b: P = [x0, u, h]; rod(k, 'dark', a, b, 0.14, 10, 0.14); box(k, 'dark', x0 - 0.01, x0, u - 0.09, u + 0.09, h - 0.09, h + 0.09) }
  vent(26.6, 2.2)
  const pipe = (a: P, b: P, r = 0.05) => tube(k, 'pipe', [a, b], r, 7)
  pipe([x0 - 0.1, 23.6, 0.42], [x0 - 0.1, 32.2, 0.42], 0.07)
  pipe([x0 - 0.16, 26, 0.18], [x0 - 0.16, 32.2, 0.18], 0.06)
  for (const [n, t] of [[23.55, 4.4], [23.8, 3.2], [30.6, 6], [31.0, 4.0]]) pipe([x0 - 0.06, n, 0.3], [x0 - 0.06, n, t], 0.04)

  // the passage face is plain green; the stair and the red and grey door against it belong to inside/passage.ts

  // east face, on the narrow alley
  for (const u of [19.6, 24.3, 29.2]) window(k, 'e', x1, { u, h: 1.0, w: u < 20 ? 1.8 : 1.3, t: 2.35, grill: 0.22 })
  for (const u of [25.6, 31]) window(k, 'e', x1, { u, h: 4.15, w: 1.1, t: 5.35, grill: 0.14 })
  k.box(M.lime, x1, x1 + 0.45, 27.4, 29.2, 3.5, 4.7)
  for (const n of [18.0, 18.35, 27]) pipe([x1 + 0.06, n, 0], [x1 + 0.06, n, n < up ? 4.4 : 6], 0.035)

  // garden-end side: the upper floor hangs over the path; blue door with yellow panels
  const d0 = 10.35, d1 = 11.45
  box(k, 'blue', d0 - 0.1, d1 + 0.1, n1, n1 + 0.03, 0, 2.35)
  box(k, 'skyBlue', d0, d1, n1 + 0.03, n1 + 0.05, 0.05, 2.25)
  for (const x of [d0 + 0.1, d0 + 0.62]) for (const [a, b] of [[0.2, 0.55], [0.7, 1.1], [1.25, 1.65], [1.8, 2.12]]) box(k, 'door', x, x + 0.38, n1 + 0.05, n1 + 0.058, a, b)
  box(k, 'steel', d0 + 0.5, d0 + 0.56, n1 + 0.05, n1 + 0.09, 1.0, 1.2)
  window(k, 'n', n1, { u: 14.9, h: 1.2, w: 1.1, t: 2.2 })
  box(k, 'white', 12, 12.25, n1, n1 + 0.012, 1.65, 1.9)
  for (const u of [11.4, 15.2]) window(k, 'n', over, { u, h: 4.1, w: 1.2, t: 5.3, grill: 0.12 })
}
