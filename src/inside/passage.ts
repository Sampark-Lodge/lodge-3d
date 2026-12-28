/** The open passage between reception and lodging, with the blue stair. */
import * as THREE from 'three'
import type { Site } from '../kit'
import { BRIDGE, STAIR } from '../layout'
import { M } from '../materials'
import { B, G, upright } from './common'
import { on, plate } from './fittings'

export function passage(s: Site) {
  const k = s.base
  const { x0, x1, n0, n1, top } = STAIR
  const steps = 18, rise = top / steps, run = (x1 - x0) / steps
  // treads of three cream slats
  for (let i = 1; i <= steps; i++) {
    const h = i * rise, x = x1 - i * run
    for (let j = 0; j < 3; j++) B(k, M.tread, x + j * 0.098, x + j * 0.098 + 0.078, n0 + 0.04, n1 - 0.04, h - 0.04, h)
  }
  for (const n of [n0 + 0.02, n1 - 0.02]) {
    k.rod(M.railBlue, [x1 + 0.05, n, 0.1], [x0, n, top - 0.06], 0.055, 4)
  }
  // hand rail with close posts on the open side
  k.rod(M.railBlue, [x1, n0, rise + 0.9], [x0, n0, top + 0.9], 0.035, 8)
  k.rod(M.railBlue, [x1, n0, rise + 0.48], [x0, n0, top + 0.48], 0.014, 5)
  for (let i = 1; i <= steps; i++) k.rod(M.railBlue, [x1 - (i - 0.5) * run, n0, i * rise - 0.05], [x1 - (i - 0.5) * run, n0, i * rise + 0.9], i % 4 === 1 ? 0.025 : 0.012, 5)
  k.rod(M.railBlue, [x1 + 0.1, n0, 0.15], [x1 + 0.02, n0, rise + 0.9], 0.035, 8)
  B(k, M.cement, x1 - 0.45, x1 + 0.3, n0 - 0.05, n1, 0, rise - 0.03)
  k.block(x0, x1 + 0.3, n0 - 0.02, n1)
  B(k, 'red', 15.6, 15.72, n0 - 0.06, n0 - 0.03, 0.55, 0.95)
  // red and grey sheet gate under the stair, against the lodging wall
  B(k, 'lightGrey', 13.3, 14.7, 17.04, 17.08, 0.6, 2.3)
  B(k, 'red', 13.38, 14.62, 17.02, 17.04, 0.68, 1.4)
  // bridge between the two buildings: pink underside, green side walls with a yellow top, open at both ends and at the stair
  const b = BRIDGE
  B(k, M.cement, b.x0, b.x1, b.n0 - 0.2, b.n1 + 0.16, b.top - 0.06, b.top)
  B(k, 'palePink', b.x0, b.x1, b.n0, b.n1, b.top - 0.2, b.top - 0.06)
  for (const x of [b.x0 - 0.03, b.x1]) B(k, 'yellow', x, x + 0.03, b.n0, x > b.x0 ? n0 : b.n1, b.top - 0.22, b.top - 0.1)
  B(k, M.mint, b.x0, b.x0 + 0.14, b.n0, b.n1, b.top, b.wall)
  B(k, 'yellow', b.x0 - 0.03, b.x0 + 0.17, b.n0, b.n1, b.wall, b.wall + 0.07)
  B(k, M.mint, b.x1 - 0.14, b.x1, b.n0, n0 - 0.02, b.top - 0.1, b.wall)
  B(k, 'yellow', b.x1 - 0.17, b.x1 + 0.03, b.n0, n0, b.wall, b.wall + 0.07)
  B(k, M.lamp, b.x1 - 0.5, b.x1 - 0.44, 14.9, 16, b.top - 0.25, b.top - 0.2)

  // drain with a grating along the reception wall
  B(k, 'black', 9.6, 18.6, 14.53, 14.82, 0.012, 0.016)
  for (let x = 9.7; x < 18.6; x += 0.12) B(k, 'darkGrey', x, x + 0.035, 14.55, 14.8, 0.016, 0.024)
  // green pipes and a fuse box
  for (const x of [10.6, 14.2, 14.42, 17.2]) k.rod(M.mint, [x, 14.57, 0], [x, 14.57, 3.2], 0.045, 8)
  k.rod(M.mint, [14.42, 14.57, 2.9], [17.2, 14.57, 2.9], 0.035, 6)
  on(k, 'lightGrey', '+n', 14.5, 15.3, 15.75, 1.75, 2.05, 0, 0.07)
  plate(k, '+n', 14.5, 15.0)
  for (const [x, h] of [[15.0, 2.45], [16.6, 2.55]]) { const c = new THREE.CircleGeometry(0.13, 14); c.rotateY(Math.PI); c.translate(x, h, -14.515); G(k, 'beamRed', c) }

  // doors towards the marriage area: brown sheet door half across, cream door swung back
  B(k, 'brown', 9.57, 9.63, 14.52, 15.35, 0.03, 2.4)
  for (let h = 0.4; h < 2.4; h += 0.4) on(k, 'darkWood', '+x', 9.63, 14.52, 15.35, h, h + 0.025, 0, 0.01)
  k.block(9.55, 9.65, 14.5, 15.35)
  B(k, 'creamShutter', 9.6, 10.5, 16.9, 16.95, 0.03, 2.35)
  on(k, 'steel', '-n', 16.9, 10.35, 10.39, 1.05, 1.25, 0, 0.04)
  k.block(9.6, 10.5, 16.88, 16.97)
  k.rod(M.darkWood, [9.6, 14.5, 2.45], [9.6, 17.1, 2.45], 0.025, 6)

  // broom leaning by the door
  k.rod(M.tread, [10.9, 16.9, 0.1], [10.7, 17.05, 1.3], 0.014, 5)
  const broom = new THREE.Shape(); broom.moveTo(10.8, 0.015); broom.lineTo(11.1, 0.015); broom.lineTo(10.97, 0.14); broom.lineTo(10.9, 0.14)
  upright(k, 'orange', broom, 'x', 16.92, 0.04)
}
