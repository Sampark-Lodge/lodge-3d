/** Inside the reception: entrance hall, big hall, wash lobby, toilet and guest room. */
import * as THREE from 'three'
import type { Site } from '../kit'
import { RECEPTION as R } from '../layout'
import { M } from '../materials'
import { MARBLE, LEAFTILE, ATLAS, B, G, GLOW, REGION, W, face, flat, picture, slab, upright, type Color } from './common'
import { aircon, downlight, niche, on, plate, shutter, wallFan, type Facing } from './fittings'
import type { Fans } from './furniture'

const F = R.floor, C = R.ceiling

/** Marble skirting and the black line in the floor, round the inside of a room. */
function border(s: Site, x0: number, x1: number, n0: number, n1: number, gaps: { f: Facing; a: number; b: number }[]) {
  const sides: [Facing, number, number, number][] = [['+n', n0, x0, x1], ['-n', n1, x0, x1], ['+x', x0, n0, n1], ['-x', x1, n0, n1]]
  for (const [f, at, a, b] of sides) {
    let from = a
    for (const g of gaps.filter((g) => g.f === f).sort((p, q) => p.a - q.a)) { on(s.base, MARBLE, f, at, from, g.a, F, F + 0.13, 0, 0.012); from = g.b }
    on(s.base, MARBLE, f, at, from, b, F, F + 0.13, 0, 0.012)
  }
  const d = 0.28, t = 0.07
  B(s.base, 'black', x0 + d, x1 - d, n0 + d, n0 + d + t, F, F + 0.004)
  B(s.base, 'black', x0 + d, x1 - d, n1 - d - t, n1 - d, F, F + 0.004)
  B(s.base, 'black', x0 + d, x0 + d + t, n0 + d + t, n1 - d - t, F, F + 0.004)
  B(s.base, 'black', x1 - d - t, x1 - d, n0 + d + t, n1 - d - t, F, F + 0.004)
}
function frame(s: Site, along: 'x' | 'n', c: number, a: number, b: number, h1: number, t = 0.23) {
  for (const [p, q, u] of [[a - 0.07, a, F], [b, b + 0.07, F], [a, b, h1]] as const) {
    const h = u === F ? h1 + 0.07 : h1 + 0.07
    if (along === 'x') B(s.base, 'darkWood', p, q, c - t / 2, c + t / 2, u, h); else B(s.base, 'darkWood', c - t / 2, c + t / 2, p, q, u, h)
  }
}
const poly = (pts: number[][]) => {
  const s = new THREE.Shape()
  s.moveTo(pts[0][0], pts[0][1])
  for (const p of pts.slice(1)) if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1])
  return s
}
const disc = (x: number, n: number, r: number, hole = 0) => {
  const s = new THREE.Shape(); s.absarc(x, n, r, 0, Math.PI * 2, false)
  if (hole) { const h = new THREE.Path(); h.absarc(x, n, hole, 0, Math.PI * 2, true); s.holes.push(h) }
  return s
}

/* ---------- entrance hall ---------- */
function hall(s: Site) {
  const k = s.base, roof = s.roof
  W(k, 'x', 'cream', 'paleBlue', 3.6, 7.9, 10.3, 0, C, [{ a: 6.0, b: 6.95, h0: 0, h1: 2.4 }])
  frame(s, 'x', 10.3, 6.0, 6.95, 2.4)
  shutter(k, '-n', 10.2, 4.45, 5.5, 1.05, 2.4, 'creamShutter', 2)
  for (const h of [1.5, 1.75, 2.0]) on(k, 'white', '-n', 10.2, 4.45, 5.5, h, h + 0.02, 0.06, 0.075)
  on(k, 'white', '-n', 10.2, 4.3, 5.65, 2.5, 2.56, 0, 0.03)
  plate(k, '-n', 10.2, 5.75)
  plate(k, '+n', 7.6, 7.2)
  wallFan(k, '+n', 7.6, 7.1, 2.6)
  border(s, 3.6, 7.9, 7.6, 10.2, [{ f: '-n', a: 6.0, b: 6.95 }, { f: '+x', a: 7.9, b: 9.7 }, { f: '-x', a: 7.85, b: 9.95 }])

  // teal arch
  const arch = new THREE.Shape()
  arch.moveTo(7.6, 0); arch.lineTo(7.85, 0); arch.lineTo(7.85, 1.85); arch.absarc(8.9, 1.85, 1.05, Math.PI, 0, true)
  arch.lineTo(9.95, 0); arch.lineTo(10.4, 0); arch.lineTo(10.4, C); arch.lineTo(7.6, C)
  upright(k, 'teal', arch, 'n', 7.9, 0.2, 20)
  k.block(7.9, 8.1, 7.6, 7.85); k.block(7.9, 8.1, 9.95, 10.4)

  // ceiling: purple with a white tray and raised shapes edged in blue
  flat(roof, 'purple', 3.6, 7.9, 7.6, 10.2, C, true)
  B(roof, 'white', 4.0, 7.55, 7.98, 9.82, C - 0.022, C - 0.002)
  for (const [x0, x1, n0, n1] of [[3.94, 7.61, 7.92, 7.98], [3.94, 7.61, 9.82, 9.88], [3.94, 4.0, 7.98, 9.82], [7.55, 7.61, 7.98, 9.82]]) B(roof, 'gold', x0, x1, n0, n1, C - 0.04, C - 0.002)
  const raised = (p: number[][], c: Color = 'magenta') => slab(roof, c, 'ceilBlue', poly(p), C - 0.085, 0.06, 6)
  const m = 8.9
  for (const d of [1, -1]) {
    raised([[4.12, m + 0.8 * d], [5.25, m + 0.8 * d], [5.22, m + 0.56 * d], [4.75, m + 0.3 * d, 4.12, m + 0.3 * d]])
    raised([[6.45, m + 0.52 * d], [6.55, m + 0.8 * d], [7.43, m + 0.8 * d], [7.43, m + 0.24 * d], [6.85, m + 0.26 * d, 6.45, m + 0.52 * d]])
  }
  raised([[4.12, m + 0.19], [4.72, m + 0.2, 5.28, m], [4.72, m - 0.2, 4.12, m - 0.19]])
  raised([[5.4, m + 0.68], [5.75, m + 0.45, 6.25, m + 0.68], [6.3, m + 0.25, 6.55, m], [6.3, m - 0.25, 6.25, m - 0.68], [5.75, m - 0.45, 5.4, m - 0.68], [5.6, m]], 'coral')
  raised([[6.85, m], [7.05, m + 0.14, 7.43, m + 0.13], [7.43, m - 0.13], [7.05, m - 0.14, 6.85, m]])
  for (const x of [4.3, 5.75, 7.2]) for (const n of [7.78, 10.03]) downlight(roof, x, n, C - 0.004)
}

/* ---------- big hall ---------- */
function bigHall(s: Site, fans: Fans) {
  const k = s.base, roof = s.roof
  W(k, 'n', 'paleBlue', 'cream', 10.4, 14.3, 8, 0, C)
  W(k, 'n', 'cream', LEAFTILE, 10.4, 14.3, 13.8, 0, C)
  border(s, 8.1, 13.7, 7.6, 14.3, [{ f: '+x', a: 7.6, b: 10.4 }, { f: '-x', a: R.lobby.hallDoor.n0 - 0.07, b: R.lobby.hallDoor.n1 + 0.07 }])
  for (const [a, b] of [[8.75, 9.9], [11.85, 13]]) {
    shutter(k, '-n', 14.3, a, b, 1.15, 2.3, 'pinkShutter', 2, false)
  }
  aircon(k, '+x', 8.1, 12.9, 2.45)
  wallFan(k, '+x', 8.1, 11.4, 2.55)
  plate(k, '+x', 8.1, 11.9); plate(k, '-x', 13.7, 11.8); plate(k, '+n', 7.6, 10.2); plate(k, '-n', 14.3, 13.4, 1.2)

  // slat wall to the lobby, with its door and the lit carved panel
  const lb = R.lobby, d = lb.hallDoor
  W(k, 'n', M.slat, M.mint, 7.6, lb.n0 - 0.2, 13.8, 0, C)
  W(k, 'n', M.slat, 'paleBlue', lb.n0 - 0.2, 10.4, 13.8, 0, C, [{ a: d.n0, b: d.n1, h0: 0, h1: d.top }])
  frame(s, 'n', 13.8, d.n0, d.n1, d.top)
  // swung in, flat against the lobby's outer wall
  B(k, 'darkWood', 13.93, 14.85, lb.n0 + 0.01, lb.n0 + 0.06, F, 2.43)
  k.block(13.93, 14.85, lb.n0, lb.n0 + 0.06)
  on(k, 'darkWood', '-x', 13.7, 7.88, 8.74, 1.05, 2.62, 0, 0.04)
  for (const [a, b, h0, h1] of [[7.93, 8.0, 1.1, 2.57], [8.62, 8.69, 1.1, 2.57], [8.0, 8.62, 1.1, 1.18], [8.0, 8.62, 2.49, 2.57]]) on(k, 'wood', '-x', 13.7, a, b, h0, h1, 0.04, 0.07)
  face(k, GLOW, REGION.amber, '-x', 13.652, 8.0, 8.62, 1.18, 2.49)
  plate(k, '+n', 7.6, 13.5, 0.9)

  // ceiling
  flat(roof, 'purple', 8.1, 13.7, 7.6, 14.3, C, true)
  // two ringed circles over the walkway
  for (const [x, r] of [[10.15, 1.08], [12.35, 0.72]] as const) {
    slab(roof, 'rosePink', 'gold', disc(x, 8.9, r, r * 0.72), C - 0.07, 0.068, 16)
    slab(roof, 'ceilBlue', 'ceilBlue', disc(x, 8.9, r * 0.55, r * 0.47), C - 0.04, 0.038, 16)
    slab(roof, 'rosePink', 'ceilBlue', disc(x, 8.9, r * 0.18), C - 0.05, 0.048, 12)
  }
  B(roof, 'rosePink', 11.1, 11.8, 8.6, 9.2, C - 0.04, C - 0.004)
  // red beam with flood lamps
  B(roof, 'beamRed', 8.1, 13.7, 10.14, 10.46, 2.88, C - 0.002)
  B(roof, 'beamRed', 10.75, 11.05, 10.08, 10.52, 2.93, C - 0.004)
  for (const x of [9.5, 12.3]) {
    B(roof, 'black', x - 0.19, x + 0.19, 10.0, 10.138, 2.82, 3.06)
    B(roof, M.lamp, x - 0.14, x + 0.14, 9.985, 10.0, 2.87, 3.01)
  }
  // cream tray with blue lines and yellow bars over the far part
  B(roof, 'cream', 9.1, 12.75, 11.05, 13.85, C - 0.09, C - 0.002)
  for (const n of [11.0, 13.85]) B(roof, 'ceilBlue', 9.1, 12.75, n, n + 0.05, C - 0.094, C - 0.002)
  for (const [x0, x1, n0, n1] of [[8.45, 13.35, 10.66, 10.72], [8.45, 13.35, 14.08, 14.14], [8.45, 8.51, 10.72, 14.08], [13.29, 13.35, 10.72, 14.08]]) B(roof, 'gold', x0, x1, n0, n1, C - 0.03, C - 0.002)
  for (const x of [10.55, 11.15]) for (const n of [10.75, 13.55]) B(roof, 'gold', x, x + 0.16, n, n + 0.65, C - 0.13, C - 0.095)
  for (const n of [12.05, 12.55]) for (const x of [8.7, 12.45]) B(roof, 'gold', x, x + 0.7, n, n + 0.14, C - 0.13, C - 0.095)
  const cap = new THREE.CircleGeometry(0.58, 24); cap.rotateX(Math.PI / 2); cap.translate(10.92, C - 0.096, -12.45); G(roof, 'purple', cap)
  slab(roof, 'ceilBlue', 'ceilBlue', disc(10.92, 12.45, 0.62, 0.55), C - 0.12, 0.028, 16)
  fans.add(s, 10.92, 12.45, 2.86, C - 0.1)
  fans.add(s, 12.35, 8.9, 2.86, C - 0.05)
  for (const x of [8.35, 9.6, 12.2, 13.5]) for (const n of [10.9, 14.18]) downlight(roof, x, n, C - 0.004)
  for (const x of [8.6, 11.45, 13.4]) for (const n of [7.85, 9.95]) downlight(roof, x, n, C - 0.004)
}

/* ---------- wash lobby and toilet ---------- */
function lobby(s: Site) {
  const k = s.base, roof = s.roof
  const { bath1: b1, bath2: b2 } = R
  W(k, 'x', 'paleBlue', LEAFTILE, 13.9, 17.5, 10.4, 0, C, [{ a: b1.door.x0, b: b1.door.x1, h0: 0, h1: b1.door.top }])
  frame(s, 'x', 10.4, b1.door.x0, b1.door.x1, b1.door.top)
  // walls between the two bathrooms; the first line closes the corner with tiles
  on(k, LEAFTILE, '-n', b2.n0 - b2.wall, b2.x0 - b2.wall, b2.x0, 0, C, 0, 0.005)
  W(k, 'n', LEAFTILE, 'white', b2.n0 - b2.wall, b2.n1, b2.x0 - b2.wall / 2, 0, C, [], b2.wall)
  W(k, 'x', LEAFTILE, 'white', b2.x0, b2.x1, b2.n0 - b2.wall / 2, 0, C, [], b2.wall)
  const lb = R.lobby, d = lb.door
  // granite counter with an oval basin, mirror and light
  B(k, M.darkTile, 15.95, 17.44, 9.9, 10.3, F, 0.9, true)
  B(k, M.granite, 15.85, 17.5, 9.82, 10.3, 0.9, 0.96)
  B(k, M.granite, 15.85, 17.5, 10.265, 10.3, 0.96, 1.25)
  const basin = new THREE.LatheGeometry([[0, 0], [0.14, 0], [0.2, 0.07], [0.22, 0.15], [0.19, 0.15], [0.16, 0.08], [0, 0.05]].map(([r, h]) => new THREE.Vector2(r, h)), 18)
  basin.scale(1.35, 1, 0.85); basin.translate(16.45, 0.96, -10.03); G(k, 'white', basin)
  k.rod(M.steel, [16.45, 10.22, 0.96], [16.45, 10.22, 1.22], 0.018, 6)
  k.rod(M.steel, [16.45, 10.22, 1.2], [16.45, 10.12, 1.18], 0.014, 6)
  const bucket = new THREE.CylinderGeometry(0.12, 0.11, 0.22, 12); bucket.translate(17.2, 1.07, -10.08); G(k, 'orange', bucket)
  const lid = new THREE.CylinderGeometry(0.125, 0.125, 0.03, 12); lid.translate(17.2, 1.195, -10.08); G(k, 'black', lid)
  on(k, M.mirror, '-n', 10.3, 16.05, 17.0, 1.35, 2.15, 0, 0.014)
  on(k, M.lamp, '-n', 10.3, 16.3, 16.75, 2.32, 2.4, 0, 0.06)
  plate(k, '-n', 10.3, 17.3)
  // grey sliding door to the fooding area, standing aside on its rail; wrapped outside
  frame(s, 'n', 17.6, d.n0, d.n1, d.top)
  const e = d.n1 + 0.08 // leaf from e
  B(k, 'lightGrey', 17.722, 17.762, e, e + 0.85, 0.06, 2.42)
  face(k, ATLAS, REGION.wrap, '+x', 17.766, e, e + 0.85, 0.06, 2.42)
  for (const h of [0.55, 1.35, 1.95]) on(k, 'grey', '-x', 17.722, e + 0.06, e + 0.79, h, h + 0.03, 0, 0.008)
  B(k, 'darkGrey', 17.712, 17.79, d.n0 - 0.1, e + 0.95, 2.46, 2.52)
  B(k, 'greyBlue', 17.71, 18.05, d.n0, d.n1, 0, 0.08)
  k.block(17.72, 17.77, e, e + 0.85)
  flat(roof, 'paleBlue', lb.x0, lb.x1, lb.n0, lb.n1, C, true)
  downlight(roof, 15.2, 9.5, C - 0.004); downlight(roof, 16.8, 9.5, C - 0.004)
  on(roof, 'darkGrey', '-n', 10.3, 14.6, 16.2, 2.68, C - 0.004, 0, 0.012)

  // bathroom 1: L-shaped, leaf tiles, WC at the end of the long arm, shower in the short one, yellow ceiling; door swung inside
  B(k, 'brown', 14.24, 14.29, 10.5, 11.35, F, 2.27)
  k.block(14.24, 14.29, 10.5, 11.35)
  const wall = b2.n0 - b2.wall, side = b2.x0 - b2.wall
  flat(k, MARBLE, b1.x0, b1.x1, b1.n0, wall, F + 0.006)
  flat(k, MARBLE, b1.x0, side, wall, b1.n1, F + 0.006)
  wc(k, 14.75, b1.n1)
  on(k, 'gold', '-n', b1.n1, 14.05, 14.35, 1.9, 2.05, 0, 0.09)
  k.rod(M.steel, [13.93, 13.4, 0.5], [13.93, 13.4, 1.0], 0.02, 6)
  // shower and tap on the far wall, with the small red window above
  B(k, 'steel', 17.44, 17.5, 11.25, 11.33, 1.3, 1.38); B(k, 'steel', 17.38, 17.5, 11.27, 11.31, 0.85, 0.89)
  k.rod(M.steel, [17.5, 11.3, 2.15], [17.25, 11.3, 2.1], 0.014, 6); B(k, 'white', 17.17, 17.31, 11.23, 11.37, 2.06, 2.1)
  on(k, 'beamRed', '-x', 17.5, 11.0, 11.6, 2.35, 2.62, 0, 0.012); on(k, 'black', '-x', 17.5, 11.04, 11.56, 2.39, 2.58, 0.012, 0.016)
  flat(roof, 'yellow', b1.x0, b1.x1, b1.n0, wall, 2.7, true)
  flat(roof, 'yellow', b1.x0, side, wall, b1.n1, 2.7, true)
  downlight(roof, 14.75, 12.6, 2.696, 0.11); downlight(roof, 16.6, 11.3, 2.696, 0.11)

  // bathroom 2, from the kitchen side. NOT photographed inside: plain white with a WC and a tap
  flat(k, MARBLE, b2.x0, b2.x1, b2.n0, b2.n1, F + 0.006)
  wc(k, 16.25, b2.n1)
  B(k, 'steel', 15.7, 15.8, 12.75, 12.79, 0.75, 0.79)
  flat(roof, 'white', b2.x0, b2.x1, b2.n0, b2.n1, 2.7, true)
  downlight(roof, 16.6, 13.2, 2.696, 0.11)
}

/** Toilet with cistern, its back against a wall at n. */
function wc(k: Site['base'], x: number, n: number) {
  B(k, 'white', x - 0.25, x + 0.25, n - 0.2, n - 0.01, 0.55, 0.92)
  const pot = new THREE.LatheGeometry([[0.1, 0], [0.12, 0.2], [0.19, 0.38], [0.2, 0.43], [0.14, 0.43], [0.1, 0.33], [0, 0.3]].map(([r, h]) => new THREE.Vector2(r, h)), 14)
  pot.scale(0.95, 1, 1.25); pot.translate(x, F, -(n - 0.43)); G(k, 'white', pot)
  const seat = new THREE.CylinderGeometry(0.2, 0.2, 0.03, 14); seat.scale(0.95, 1, 1.15); seat.rotateX(Math.PI / 2 - 0.15); seat.translate(x, 0.82, -(n - 0.22)); G(k, 'white', seat)
  k.block(x - 0.25, x + 0.25, n - 0.65, n)
}

/* ---------- guest room ---------- */
function bedroom(s: Site, fans: Fans) {
  const k = s.base, roof = s.roof
  border(s, 3.6, 7.9, 10.4, 14.3, [{ f: '+n', a: 6.0, b: 6.95 }])
  // door swung into the room
  B(k, 'darkWood', 6.95, 7.005, 10.41, 11.34, F, 2.37)
  for (const [x, f] of [[6.95, '-x'], [7.005, '+x']] as const) {
    on(k, 'wood', f, x, 10.62, 11.16, 0.35, 2.15, 0, 0.006)
    for (const [dn, h] of [[0, 0.55], [0.16, 0.75], [-0.16, 0.75], [0, 0.95], [0.16, 1.15], [0, 1.85]]) {
      const d = new THREE.CircleGeometry(dn === 0 && h > 1.5 ? 0.09 : 0.12, 4); d.rotateY(f === '-x' ? -Math.PI / 2 : Math.PI / 2); d.translate(x + (f === '-x' ? -0.009 : 0.009), h, -(10.89 + dn)); G(k, 'darkWood', d)
    }
    on(k, 'gold', f, x, 11.2, 11.23, 1.05, 1.3, 0.01, 0.05)
  }
  k.block(6.95, 7.01, 10.4, 11.34)
  // carved bed against the road-side wall
  const head = new THREE.Shape()
  head.moveTo(11.3, F); head.lineTo(13.1, F); head.lineTo(13.1, 1.05)
  head.quadraticCurveTo(12.95, 1.3, 12.65, 1.2); head.quadraticCurveTo(12.5, 1.55, 12.2, 1.38); head.quadraticCurveTo(11.9, 1.55, 11.75, 1.2); head.quadraticCurveTo(11.45, 1.3, 11.3, 1.05)
  upright(k, 'bedWood', head, 'n', 3.63, 0.09, 8)
  for (const d of [-1, 1]) {
    const heart = new THREE.TorusGeometry(0.2, 0.022, 4, 14, Math.PI * 1.4)
    heart.rotateZ(d > 0 ? -0.6 : 0.8); heart.rotateY(Math.PI / 2); heart.translate(3.725, 0.98, -(12.2 + d * 0.18)); G(k, 'darkWood', heart)
  }
  B(k, 'bedWood', 3.72, 5.7, 11.32, 13.08, F + 0.12, 0.5)
  B(k, 'bedWood', 5.7, 5.8, 11.3, 13.1, F, 0.66)
  for (const n of [11.34, 12.98]) B(k, 'darkWood', 3.75, 3.85, n, n + 0.08, F, F + 0.12)
  B(k, 'white', 3.73, 5.69, 11.35, 13.05, 0.5, 0.62)
  picture(k, ATLAS, REGION.cover, [[3.73, 11.34, 0.624], [5.69, 11.34, 0.624], [5.69, 13.06, 0.624], [3.73, 13.06, 0.624]])
  face(k, ATLAS, REGION.cover, '-n', 11.33, 3.74, 5.68, 0.38, 0.62)
  const cloth = new THREE.BoxGeometry(0.55, 0.035, 0.95); cloth.rotateY(0.5); cloth.translate(4.6, 0.645, -12.25); G(k, 'maroon', cloth)
  k.block(3.6, 5.8, 11.3, 13.1)
  // window behind the bed, door to the verandah, tube light
  shutter(k, '+x', 3.6, 11.4, 13.0, 1.05, 2.25, 'creamShutter', 4)
  shutter(k, '+x', 3.6, 13.45, 14.15, F, 2.2, 'creamShutter', 1, false)
  on(k, M.lamp, '+x', 3.6, 11.6, 12.8, 2.55, 2.61, 0, 0.05)
  plate(k, '+x', 3.6, 11.0); plate(k, '+n', 10.4, 5.7)
  // pink wall towards the garden
  shutter(k, '-n', 14.3, 4.15, 5.25, 1.15, 2.25, 'creamShutter', 2)
  shutter(k, '-n', 14.3, 6.4, 6.9, 1.15, 2.25, 'creamShutter', 1)
  niche(k, '-n', 14.3, 5.5, 6.15, 0.65, 2.15)
  aircon(k, '-n', 14.3, 5.9, 2.45)
  // shelves by the door, with a bin
  niche(k, '+n', 10.4, 7.12, 7.82, 0.45, 2.15)
  const bin = new THREE.CylinderGeometry(0.11, 0.09, 0.28, 12, 1, true); bin.translate(7.35, 0.56, -10.48); G(k, 'darkGrey', bin)
  // red almirah with an arched mirror, facing into the room
  B(k, 'red', 7.05, 7.895, 13.72, 14.295, F, 2.1, true)
  const arched = (x0: number, x1: number, h0: number, h1: number) => {
    const sh = new THREE.Shape(); sh.moveTo(x0, h0); sh.lineTo(x1, h0); sh.lineTo(x1, h1); sh.absarc((x0 + x1) / 2, h1, (x1 - x0) / 2, 0, Math.PI, false)
    return sh
  }
  upright(k, 'lightGrey', arched(7.14, 7.62, 0.55, 1.7), 'x', 13.72, 0.012)
  upright(k, M.mirror, arched(7.19, 7.57, 0.6, 1.7), 'x', 13.708, 0.008)
  on(k, 'steel', '-n', 13.72, 7.72, 7.75, 0.95, 1.15, 0, 0.03)
  // ceiling, beam, fan
  flat(roof, 'paleBlue', 3.6, 7.9, 10.4, 14.3, C, true)
  B(roof, 'paleBlue', 5.75, 6.05, 10.4, 14.3, 2.98, C - 0.002)
  fans.add(s, 5.9, 12.35, 2.72, 2.98)
}

export function rooms(s: Site, fans: Fans) {
  hall(s); bigHall(s, fans); lobby(s); bedroom(s, fans)
}
