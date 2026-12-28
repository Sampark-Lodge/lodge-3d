/** The reception building: shell, verandah, main door and the outside of its walls. */
import * as THREE from 'three'
import type { Site } from '../kit'
import { BRIDGE, RECEPTION as R } from '../layout'
import { M } from '../materials'
import { TILES, MARBLE, LEAFTILE, BRICK, ATLAS, B, G, REGION, W, face, flat, upright } from './common'
import { frosted, on, oval, plate, shutter } from './fittings'

const F = R.floor, C = R.ceiling

export function reception(s: Site) {
  const k = s.base, roof = s.roof
  // floors (inset so that they stay inside the walls)
  const lb = R.lobby, out = lb.n0 - 0.2 // outer face of the lobby wall, set back from the lane-side wall
  B(k, MARBLE, 3.45, 13.85, 7.45, 14.45, 0, F)
  B(k, MARBLE, 13.85, 17.65, out + 0.05, 14.45, 0, F)
  B(k, MARBLE, 1.95, 3.45, 10.3, 14.45, 0, F)

  // lane-side wall (faces the fooding area): mint outside, red inside, two sliding windows
  const south = [{ a: 4.3, b: 6.3, h0: 1.1, h1: 2.4 }, { a: 11.4, b: 13.2, h0: 1.1, h1: 2.4 }]
  W(k, 'x', M.mint, 'hallRed', 3.4, 13.9, 7.5, 0, C, south)
  W(k, 'x', M.mint, 'paleBlue', 13.9, 17.7, out + 0.1, 0, C)
  for (const w of south) {
    frosted(k, 7.47, w.a, w.b, w.h0, w.h1)
    on(k, 'palePink', '-n', 7.4, w.a - 0.2, w.b + 0.2, w.h1 + 0.12, w.h1 + 0.22, 0, 0.4)
    on(k, 'yellow', '-n', 7.4, w.a - 0.22, w.b + 0.22, w.h1 + 0.1, w.h1 + 0.25, 0.4, 0.43)
  }
  on(k, M.mint, '+x', 13.9, 7.4, 7.62, 0, C, 0, 0.006)
  // garden-side wall
  W(k, 'x', 'rosePink', M.mint, 3.4, 8, 14.4, 0, C)
  W(k, 'x', BRICK, M.mint, 8, 13.8, 14.4, 0, C)
  W(k, 'x', LEAFTILE, M.mint, 13.8, 15.64, 14.4, 0, C)
  W(k, 'x', 'white', M.mint, 15.64, 17.7, 14.4, 0, C)
  on(k, M.mint, '+x', 17.7, 14.29, 14.42, 0, C, 0, 0.006)
  // front wall with the main door
  W(k, 'n', M.palePink, 'cream', 7.6, 10.3, 3.5, 0, C, [{ a: R.door.n0, b: R.door.n1, h0: 0, h1: R.door.top }])
  W(k, 'n', M.palePink, 'paleBlue', 10.3, 14.3, 3.5, 0, C)
  // far wall, door to the fooding area
  W(k, 'n', 'paleBlue', M.mint, lb.n0, 10.4, 17.6, 0, C, [{ a: lb.door.n0, b: lb.door.n1, h0: 0, h1: lb.door.top }])
  const d2 = R.bath2.door
  W(k, 'n', LEAFTILE, M.mint, 10.4, 12.14, 17.6, 0, C)
  W(k, 'n', 'white', M.mint, 12.14, 14.3, 17.6, 0, C, [{ a: d2.n0, b: d2.n1, h0: 0, h1: d2.top }])

  // grey-blue base band
  on(k, 'greyBlue', '-n', 7.4, 3.4, 13.9, 0, 0.32, 0, 0.012)
  on(k, 'greyBlue', '+x', 13.9, 7.4, out, 0, 0.32, 0, 0.012)
  on(k, 'greyBlue', '-n', out, 13.9, 17.7, 0, 0.32, 0, 0.012)
  on(k, 'greyBlue', '+n', 14.5, 1.9, 17.7, 0, 0.32, 0, 0.012)
  on(k, 'greyBlue', '-x', 1.9, 10.3, 14.5, 0, 0.32, 0, 0.012)
  on(k, 'greyBlue', '+x', 17.7, lb.door.n1, d2.n0 - 0.07, 0, 0.32, 0, 0.012)
  on(k, 'greyBlue', '+x', 17.7, d2.n1 + 0.07, 14.5, 0, 0.32, 0, 0.012)
  on(k, 'greyBlue', '+x', 17.7, out, lb.door.n0, 0, 0.32, 0.014, 0.024)

  // shutters seen from the marriage area and the passage, with yellow hoods
  for (const [a, b] of [[4.2, 5.4], [6.5, 7.6], [8.8, 9.9], [11.9, 13]]) {
    shutter(k, '+n', 14.5, a, b, 1.15, 2.3, 'pinkShutter', 4)
    on(k, 'palePink', '+n', 14.5, a - 0.2, b + 0.2, 2.44, 2.53, 0, 0.38)
    on(k, 'yellow', '+n', 14.5, a - 0.22, b + 0.22, 2.42, 2.56, 0.38, 0.41)
  }

  // verandah: low wall, pillars, beam, hood with a yellow edge
  W(k, 'n', M.mint, M.palePink, 10.6, 14.5, 1.975, 0, 1.0, [], 0.15)
  W(k, 'x', M.palePink, M.mint, 2.05, 3.4, 14.425, 0, 1.0, [], 0.15)
  for (const [n0, n1] of [[10.3, 10.6], [12.25, 12.55], [14.2, 14.5]]) B(k, M.mint, 1.9, 2.2, n0, n1, n0 === 12.25 ? 1 : 0, 2.72, n0 !== 12.25)
  B(k, M.palePink, 1.9, 2.12, 10.3, 14.5, 2.72, C)
  B(k, M.palePink, 2.12, 3.4, 10.3, 10.48, 2.72, C)
  B(k, M.mint, 2.12, 3.4, 14.32, 14.5, 2.72, C)
  B(k, 'palePink', 1.45, 1.9, 9.95, 14.75, 2.72, 2.84)
  B(k, 'yellow', 1.41, 1.45, 9.91, 14.79, 2.7, 2.87)
  B(k, 'palePink', 1.9, 3.4, 9.95, 10.3, 2.721, 2.839)
  B(k, 'yellow', 1.45, 3.4, 9.91, 9.95, 2.7, 2.87)
  // verandah window with its grille, on the front wall
  shutter(k, '-x', 3.4, 11.2, 12.8, 1.15, 2.35, 'creamShutter', 2, true, true)
  shutter(k, '-x', 3.4, 13.3, 14.05, F, 2.3, 'creamShutter', 1, false)

  // main door: carved leaves, the one on the garden side standing open
  B(k, 'darkWood', 3.37, 3.63, R.door.n0 - 0.09, R.door.n0, 0, R.door.top + 0.09)
  B(k, 'darkWood', 3.37, 3.63, R.door.n1, R.door.n1 + 0.09, 0, R.door.top + 0.09)
  B(k, 'darkWood', 3.37, 3.63, R.door.n0, R.door.n1, R.door.top, R.door.top + 0.09)
  const top = R.door.top - 0.02
  B(k, 'wood', 3.472, 3.528, 7.9, 8.78, F, top)
  face(k, ATLAS, REGION.door, '-x', 3.469, 7.9, 8.78, F, top)
  face(k, ATLAS, REGION.door, '+x', 3.531, 8.78, 7.9, F, top)
  on(k, 'steel', '-x', 3.469, 8.68, 8.71, 1.1, 1.5, 0.01, 0.05)
  k.block(3.4, 3.6, 7.9, 8.78)
  B(k, 'wood', 3.6, 4.48, 9.652, 9.708, F, top)
  face(k, ATLAS, REGION.door, '-n', 9.649, 3.6, 4.48, F, top)
  face(k, ATLAS, REGION.door, '+n', 9.711, 4.48, 3.6, F, top)
  on(k, 'steel', '-n', 9.649, 4.36, 4.39, 1.1, 1.5, 0.01, 0.06)
  k.block(3.6, 4.48, 9.65, 9.71)
  // tiled steps
  B(k, TILES, 3.08, 3.39, 7.75, 9.85, 0, 0.08)
  B(k, MARBLE, 3.39, 3.455, 7.9, 9.7, 0, F + 0.004)

  // bathroom 2: brown door with a leaf sprig, swung out into the kitchen
  for (const [a, b, h0, h1] of [[d2.n0 - 0.07, d2.n0, 0, d2.top + 0.07], [d2.n1, d2.n1 + 0.07, 0, d2.top + 0.07], [d2.n0, d2.n1, d2.top, d2.top + 0.07]]) B(k, 'darkWood', 17.49, 17.73, a, b, h0, h1)
  B(k, 'brown', 17.73, 18.57, d2.n0 - 0.05, d2.n0, 0.03, d2.top - 0.02)
  for (let i = 0; i < 6; i++) for (const d of [-1, 1]) oval(k, 'lightGrey', '+n', d2.n0, 18.15 + d * 0.09, 0.95 + i * 0.16 + (i > 2 ? 0.1 : 0), 0.14, 0.05, 0.004)
  on(k, 'steel', '+n', d2.n0, 18.45, 18.49, 1.05, 1.3, 0, 0.04)
  k.block(17.73, 18.57, d2.n0 - 0.05, d2.n0)
  B(k, 'greyBlue', 17.71, 17.95, d2.n0 + 0.01, d2.n1, 0, 0.08)
  on(k, 'coral', '+x', 17.7, out, lb.door.n0 - 0.08, 0.32, C, 0, 0.012)
  plate(k, '+x', 17.7, 12.95)
  // vent on the far wall
  const vent = new THREE.CircleGeometry(0.2, 16); vent.rotateY(Math.PI / 2); vent.translate(17.714, 2.6, -11.6); G(k, 'beamRed', vent)

  // parapet, roof slab
  for (const [x0, x1, n0, n1] of [[3.4, 13.9, 7.4, 7.6], [13.7, 13.9, 7.6, out], [13.7, 17.7, out, lb.n0], [3.4, BRIDGE.x0 + 0.14, 14.3, 14.5], [BRIDGE.x1 - 0.14, 17.7, 14.3, 14.5], [17.5, 17.7, lb.n0, 14.3], [3.4, 3.6, 7.6, 10.3], [1.9, 2.1, 10.3, 14.5], [2.1, 3.4, 10.3, 10.5]] as const) {
    B(roof, M.mint, x0, x1, n0, n1, C + 0.002, R.top)
    B(roof, 'yellow', x0 - 0.04, x1 + 0.04, n0 - 0.04, n1 + 0.04, R.top, R.top + 0.07)
  }
  B(roof, M.slab, 3.6, 13.8, 7.6, 14.3, C + 0.06, C + 0.18)
  B(roof, M.slab, 13.8, 17.5, lb.n0, 14.3, C + 0.06, C + 0.18)
  B(roof, M.slab, 2.1, 3.4, 10.5, 14.5, C + 0.06, C + 0.18)
  flat(roof, 'palePink', 2.12, 3.4, 10.48, 14.32, 3.06, true)
  // verandah mat
  B(k, 'redTop', 2.3, 3.2, 10.9, 12.3, F, F + 0.015)
  const mat = new THREE.Shape(); mat.moveTo(10.5, F); mat.lineTo(11.1, F); mat.lineTo(10.9, F + 0.02); mat.lineTo(10.5, F + 0.02)
  upright(k, 'darkGreen', mat, 'n', 2.5, 0.7)
}
