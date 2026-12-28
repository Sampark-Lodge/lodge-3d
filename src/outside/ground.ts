/** Lane, drain and lawn; the island under them is in islands.ts. Floors inside the buildings belong to inside.ts. */
import * as THREE from 'three'
import { Kit as Model, at, type Kit, type Site, type Spot } from '../kit'
import { GARDEN, LIGHT_BAR, LODGING } from '../layout'
import { weak } from '../device'
import { M } from '../materials'
import { crown, lawn } from './leaves'
import { seeded } from '../textures'
import { box, rod, tint, type Colour, O } from './common'

export function ground(s: Site) {
  const k = s.base
  // cement strip with its ramps before the gates
  k.box(O.cement, -1.6, 0, 0, 34, -0.1, -0.005)
    // side lane, with the open drain on its far side
  k.box(O.cement, -1.6, 35, -3.4, -0.12, -0.1, -0.012)
  box(k, 'drain', -1.6, 35, -3.75, -3.4, -0.09, -0.055)
  box(k, 'kerb', -1.6, 35, -3.9, -3.75, -0.08, 0.05)
  // garden, east alley and the path behind the lodging
  k.box(O.grass, 0, 9.5, 23.4, 34, -0.08, 0)
  k.box(O.cement, 17.3, 18.7, 17.1, 32.4, -0.08, -0.004)
  k.box(O.cement, 9.5, 18.7, 32.4, 34, -0.08, -0.002)
  // litter-grey weeds beside the drain
  const r = seeded(5)
  for (let i = 0; i < 90; i++) {
    const x = r() * 30, n = -4.0 - r() * 0.55
    tint(k, r() > 0.5 ? 'leafDark' : 'stone', new THREE.IcosahedronGeometry(0.04 + r() * 0.09, 0).scale(1, 0.5, 1).translate(x, -0.04, -n))
  }
  // round stepping stones
  const stones: [number, number][] = [[3.2, 30.3], [4.2, 30.9], [5.2, 31.35], [6.25, 31.7], [7.3, 32.15], [8.3, 32.7], [9.05, 33.3]]
  for (const [x, n] of stones) tint(k, 'stone', new THREE.CylinderGeometry(0.29, 0.3, 0.05, 12).translate(x, 0.0, -n))
  lightBar(s)
  // garden hose, coiled up by the lodging wall
  for (const [i, r] of [0.3, 0.27, 0.31, 0.28].entries()) tint(k, 'trunk', new THREE.TorusGeometry(r, 0.014, 4, 20).rotateX(Math.PI / 2).translate(8.95 + i * 0.008, 0.02 + i * 0.026, -25))
  pots(k)
  if (!weak) lawn(k, 0, 9, 23.5, 33.5, 480, 0.075)
}

/** Blue bar along the lodging on a thin yellow post, with focus lights turned towards the lawn. */
function lightBar(s: Site) {
  const k = s.base, { x, n0, n1, h, post, lights } = LIGHT_BAR
  rod(k, 'skyBlue', [x, n0, h], [x, n1, h], 0.035, 6)
  rod(k, 'truss', [x, post, 0], [x, post, h], 0.035, 6)
  k.block(x - 0.05, x + 0.05, post - 0.05, post + 0.05)
  rod(k, 'skyBlue', [x, post, h], [LODGING.x0, post + 0.5, h], 0.018, 5) // stay to the wall
  for (const n of lights) {
    rod(k, 'dark', [x, n, h], [x - 0.02, n, h + 0.12], 0.015, 4)
    // lamp body and its bright face, tilted down to the lawn
    const turn = (g: THREE.BufferGeometry) => g.rotateZ(0.5).translate(x - 0.06, h + 0.17, -n)
    tint(k, 'dark', turn(new THREE.BoxGeometry(0.16, 0.18, 0.26)))
    k.add(M.lamp, turn(new THREE.BoxGeometry(0.012, 0.14, 0.22).translate(-0.085, 0, 0)))
  }
  // evening light on the lawn; weak computers get only the first
  for (const n of [28.6, 25.6]) {
    const l = new THREE.PointLight('#fff0d0', 26, 13, 1.5)
    l.position.copy(at((GARDEN.x0 + x) / 2 + 1.6, n, 2.9))
    s.lamps.push(l)
  }
}

/** Flower pots of the garden: marigolds, crotons, small palms and the round bright bush. */
function pots(k: Kit) {
  const r = seeded(11)
  const pot = (c: Colour) => { const m = new Model(); tint(m, c, new THREE.CylinderGeometry(0.17, 0.11, 0.26, 8).translate(0, 0.13, 0)); tint(m, c, new THREE.CylinderGeometry(0.19, 0.19, 0.04, 8).translate(0, 0.26, 0)); return m }
  const leafAt = (m: Kit, c: Colour, x: number, y: number, z: number, s: number, flat = 0.55) =>
    tint(m, c, new THREE.TetrahedronGeometry(s).scale(1, flat, 1).rotateY(r() * 6).rotateX((r() - 0.5) * 1.4).translate(x, y, z))
  if (!weak) return leafyPots(k, pot)
  const marigold = pot('pot'), croton = pot('pot'), palm = pot('potPale'), bush = pot('pot')
  for (let i = 0; i < 90; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 0.28; leafAt(marigold, r() > 0.4 ? 'leaf' : 'leafLight', Math.cos(a) * d, 0.3 + r() * 0.3, Math.sin(a) * d, 0.09) }
  for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 0.25; tint(marigold, 'marigold', new THREE.IcosahedronGeometry(0.038, 0).translate(Math.cos(a) * d, 0.55 + r() * 0.1, Math.sin(a) * d)) }
  rod(croton, 'trunk', [0, 0, 0.25], [0, 0, 0.9], 0.02)
  for (let i = 0; i < 110; i++) { const a = r() * 6.3, y = 0.38 + r() * 0.75, d = (0.1 + r() * 0.2) * (1.3 - y * 0.6); leafAt(croton, (['croton', 'leafDark', 'leaf', 'croton', 'cream'] as const)[Math.floor(r() * 5)], Math.cos(a) * d, y, Math.sin(a) * d, 0.12, 0.3) }
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.3 + r(), reach = 0.3 + r() * 0.2, top = 0.75 + r() * 0.5
    const p = [0, 0.45, 1].map((t) => [Math.cos(a) * reach * t, Math.sin(a) * reach * t, 0.28 + (top - 0.28) * Math.sin(t * 2.1)] as [number, number, number])
    rod(palm, 'leafDark', p[0], p[1], 0.012, 3); rod(palm, 'leaf', p[1], p[2], 0.035, 3, 0.002)
    for (let j = 0; j < 4; j++) { const t = 0.4 + j * 0.15; leafAt(palm, 'leafLight', Math.cos(a) * reach * t, 0.28 + (top - 0.28) * Math.sin(t * 2.1), -Math.sin(a) * reach * t, 0.1, 0.2) }
  }
  for (let i = 0; i < 190; i++) { const a = r() * 6.3, b = Math.acos(r() * 1.6 - 0.8), d = 0.22 + r() * 0.12; leafAt(bush, r() > 0.25 ? 'leafLight' : 'leaf', Math.cos(a) * Math.sin(b) * d, 0.58 + Math.cos(b) * d * 0.85, Math.sin(a) * Math.sin(b) * d, 0.09, 0.35) }
  placePots(k, marigold, croton, palm, bush, r)
}
function placePots(k: Kit, marigold: Model, croton: Model, palm: Model, bush: Model, r: () => number) {
  const spots = (list: [number, number, number?][]): Spot[] => list.map(([x, n, s]) => ({ x, n, scale: s ?? 1, turn: r() * 6 }))
  // Owner's wish: along the walls, the middle of the lawn free. Back wall x = 1.9 to 7.3, lodging wall n = 26 to 31.4, two by the road wall; gates and stepping stones stay clear
  const back = 33.3, side = 8.8
  k.copies(marigold, spots([[2.8, back], [6.4, back], [side, 26.9], [side, 28.7], [side, 30.5], [0.75, 30.9]]))
  k.copies(croton, spots([[3.7, back, 1.1], [5.5, back, 1.1], [side, 27.8], [side, 29.6]]))
  k.copies(palm, spots([[1.9, back, 1.15], [7.3, back, 1.15], [0.75, 31.7]]))
  k.copies(bush, spots([[4.6, back, 1.15], [side, 26], [side, 31.4]]))
}

/** The same plants with real leaves. */
function leafyPots(k: Kit, pot: (c: Colour) => Model) {
  const r = seeded(11), marigold = pot('pot'), croton = pot('pot'), palm = pot('potPale'), bush = pot('pot')
  crown(marigold, ['leaf', 'leafLight', 'leafDark'], [0, 0.43, 0], [0.28, 0.17, 0.28], 420, 0.075, r)
  for (let i = 0; i < 12; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * 0.25, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.58 + r() * 0.07
    crown(marigold, ['marigold'], [x, y, z], [0.028, 0.02, 0.028], 46, 0.024, r)
  }
  rod(croton, 'trunk', [0, 0, 0.25], [0, 0, 0.9], 0.02, 6)
  crown(croton, ['croton', 'leafDark', 'leaf', 'croton', 'cream'], [0, 0.78, 0], [0.26, 0.42, 0.26], 330, 0.15, r)
  crown(bush, ['leafLight', 'leafLight', 'leaf'], [0, 0.58, 0], [0.34, 0.3, 0.34], 900, 0.065, r)
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 6.3 + r(), reach = 0.35 + r() * 0.25, top = 0.8 + r() * 0.5
    const on = (t: number): [number, number, number] => [Math.cos(a) * reach * t, Math.sin(a) * reach * t, 0.28 + (top - 0.28) * Math.sin(t * 2.1)]
    for (let j = 0; j < 6; j++) rod(palm, 'leafDark', on(j / 6), on((j + 1) / 6), 0.008 * (1 - j / 7), 4, 0.008 * (1 - (j + 1) / 7))
    for (let j = 3; j < 24; j++) for (const s of [-1, 1]) {
      const p = on(j / 24), long = 0.2 * Math.sin(0.5 + j / 24 * 2.4), q: [number, number, number] = [p[0] + (Math.cos(a) * 0.5 - Math.sin(a) * s) * long, p[1] + (Math.sin(a) * 0.5 + Math.cos(a) * s) * long, p[2] - long * 0.35]
      rod(palm, j % 3 ? 'leafLight' : 'leaf', p, q, 0.007, 3, 0.001)
    }
  }
  placePots(k, marigold, croton, palm, bush, r)
}
