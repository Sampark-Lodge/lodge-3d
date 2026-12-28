/** Sink nook between the reception and the kitchen, and the kitchen floor things. */
import * as THREE from 'three'
import type { Site } from '../kit'
import { NOOK } from '../layout'
import { M } from '../materials'
import { B, G, W, flat } from './common'
import { on, plate } from './fittings'

export function kitchen(s: Site) {
  const k = s.base
  // red wall with the wide sliding opening, grey sheet door slid aside
  W(k, 'n', M.coral, M.coral, 10.4, NOOK.n1 + 0.1, NOOK.x1, 0, 3.5, [{ a: 10.85, b: 12.35, h0: 0, h1: 2.55 }], 0.14)
  B(k, 'yellowWall', 19.9, 20.1, 10.8, 10.85, 0, 2.55)
  B(k, 'lightGrey', 20.09, 20.13, 12.3, 13.75, 0.04, 2.6)
  for (const n of [12.31, 13.02, 13.72]) on(k, 'grey', '+x', 20.13, n, n + 0.03, 0.04, 2.6, 0, 0.015)
  for (const h of [0.05, 0.85, 1.7, 2.55]) on(k, 'grey', '+x', 20.13, 12.3, 13.75, h, h + 0.04, 0, 0.012)
  B(k, 'darkGrey', 20.08, 20.16, 10.8, 13.8, 2.62, 2.69)
  k.block(20.07, 20.14, 12.35, 13.75)
  // cream wall with a door
  W(k, 'x', 'cream', 'cream', NOOK.x0, NOOK.x1 - 0.07, NOOK.n1, 0, 3.2, [{ a: 18.45, b: 19.4, h0: 0, h1: 2.3 }], 0.12)
  B(k, 'creamShutter', 19.36, 19.4, 13.07, 13.98, 0.03, 2.28)
  k.block(19.36, 19.4, 13.06, 13.98)
  flat(s.roof, M.ceilingWhite, NOOK.x0, NOOK.x1, 10.4, NOOK.n1, 3.2, true)

  // three steel basins on a cream frame, against the reception
  const n0 = 10.6, n1 = 12.5
  for (const n of [n0, (n0 + n1) / 2, n1 - 0.05]) for (const x of [17.76, 18.24]) B(k, M.post, x, x + 0.045, n, n + 0.045, 0, 0.86)
  for (const h of [0.2, 0.82]) for (const x of [17.76, 18.24]) B(k, M.post, x, x + 0.045, n0, n1, h, h + 0.04)
  for (let i = 0; i < 3; i++) {
    const a = n0 + 0.03 + i * 0.63
    B(k, M.steel, 17.76, 18.3, a, a + 0.58, 0.86, 0.88)
    for (const [x0, x1, p, q] of [[17.76, 17.8, a, a + 0.58], [18.26, 18.3, a, a + 0.58], [17.8, 18.26, a, a + 0.04], [17.8, 18.26, a + 0.54, a + 0.58]]) B(k, M.steel, x0, x1, p, q, 0.88, 0.99)
    k.rod(M.steel, [17.72, a + 0.29, 1.25], [17.92, a + 0.29, 1.22], 0.018, 6)
    k.rod(M.steel, [18.0, a + 0.29, 0.86], [18.0, a + 0.29, 0.45], 0.025, 6)
  }
  k.block(17.72, 18.32, n0, n1)
  k.rod(M.darkWood, [17.85, 12.85, 0], [17.73, 12.7, 1.55], 0.015, 5)
  plate(k, '-n', 12.94, 19.7)

  // dark red pipe posts
  for (const [x, n] of [[21.4, 12.9], [25, 12.9], [23.2, 14.35], [27.2, 14.35]] as const) {
    k.rod(M.postRed, [x, n, 0], [x, n, 3.9], 0.06, 8)
    B(k, 'grey', x - 0.13, x + 0.13, n - 0.13, n + 0.13, 0, 0.06)
    k.block(x - 0.07, x + 0.07, n - 0.07, n + 0.07)
  }
  // blue work table with a lower rack, against the partition
  for (const [x0, x1] of [[20.9, 22.9], [23.0, 24.8]]) {
    B(k, 'tableBlue', x0, x1, 10.6, 11.35, 0.84, 0.89)
    for (const h of [0.28, 0.48]) for (let n = 10.66; n < 11.3; n += 0.13) B(k, 'brown', x0 + 0.03, x1 - 0.03, n, n + 0.022, h, h + 0.022)
    for (const x of [x0 + 0.02, (x0 + x1) / 2, x1 - 0.06]) for (const n of [10.63, 11.28]) B(k, 'brown', x, x + 0.04, n, n + 0.04, 0, 0.84)
    k.block(x0, x1, 10.6, 11.35)
  }
  // green wheelie bins, some with open lids lying by
  const bin = (x: number, n: number, turn: number, h = 1.0) => {
    const body = new THREE.CylinderGeometry(0.36, 0.28, h, 4, 1, false); body.rotateY(Math.PI / 4); body.translate(0, h / 2 + 0.05, 0)
    const rim = new THREE.BoxGeometry(0.58, 0.07, 0.6); rim.translate(0, h + 0.07, 0)
    const lid = new THREE.BoxGeometry(0.54, 0.06, 0.56); lid.translate(0, h + 0.14, 0)
    const wheels = new THREE.CylinderGeometry(0.1, 0.1, 0.56, 10); wheels.rotateX(Math.PI / 2); wheels.translate(-0.27, 0.1, 0)
    for (const [g, c] of [[body, 'green'], [rim, 'darkGreen'], [lid, 'green'], [wheels, 'black']] as const) { g.rotateY(turn); g.translate(x, 0, -n); G(k, c, g) }
    k.block(x - 0.32, x + 0.32, n - 0.32, n + 0.32)
  }
  bin(25.7, 11.2, 0.3); bin(26.45, 11.6, -0.4); bin(25.9, 12.0, 1.4, 0.85); bin(27.2, 11.1, 0.1)
  for (const [x, n, t] of [[26.4, 12.45, 0.5], [27.3, 12.1, -0.3]]) { const g = new THREE.BoxGeometry(0.52, 0.05, 0.54); g.rotateY(t); g.translate(x, 0.04, -n); G(k, 'green', g) }
  B(k, 'frameBlue', 24.95, 25.35, 11.0, 11.55, 0, 0.45, true)
  // drain channel and taps along the washing side
  B(k, 'black', 20.4, 28.5, 14.38, 14.62, 0.012, 0.018)
  for (const n of [14.34, 14.62]) B(k, M.cement, 20.4, 28.5, n, n + 0.05, 0, 0.05)
  for (let x = 21.3; x < 28; x += 1.6) {
    k.rod(M.barRust, [x, 14.7, 0.05], [x, 14.7, 0.85], 0.018, 5)
    k.rod(M.steel, [x, 14.72, 0.85], [x, 14.56, 0.83], 0.022, 6)
  }
  k.rod(M.barRust, [20.6, 14.7, 0.12], [28.4, 14.7, 0.12], 0.016, 5)
}
