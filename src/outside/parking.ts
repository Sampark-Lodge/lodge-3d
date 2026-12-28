/**
 * Parking ground across the main road, on its own island. The outline was drawn by the owner on satellite
 * pictures (0.357 m per pixel, from its own 60 m bar).
 * Kept in its own kit, so that it costs nothing while the camera looks at the lodge.
 */
import * as THREE from 'three'
import { weak } from '../device'
import { leafyTree } from './leaves'
import { Kit, type Spot } from '../kit'
import { PARKING, sat } from '../layout'
import { seeded } from '../textures'
import { box, rod, tint, O, type Colour } from './common'

type Px = [number, number]
/** Flat piece of ground, corners in picture pixels. */
function patch(k: Kit, mat: THREE.Material | Colour, px: Px[], h: number) {
  const s = new THREE.Shape(px.map((p) => { const [x, n] = sat(...p); return new THREE.Vector2(x, n) }))
  const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, h, 0)
  if (typeof mat === 'string') tint(k, mat, g.toNonIndexed()); else k.add(mat, g)
}
const round = (px: number, py: number, rx: number, ry: number, seed: number): Px[] => {
  const r = seeded(seed)
  return Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, f = 0.8 + r() * 0.35; return [px + Math.cos(a) * rx * f, py + Math.sin(a) * ry * f] as Px })
}

/** Light tree for groves (about 400 triangles). */
function treeModel() {
  const m = new Kit(), r = seeded(8)
  rod(m, 'trunk', [0, 0, 0], [0, 0, 3.4], 0.2, 5, 0.13)
  const crowns: [number, number, number, number, Colour][] = [[0, 0, 5, 1.9, 'leaf'], [1.5, 0.5, 4.2, 1.4, 'leafDark'], [-1.4, -0.4, 4.3, 1.4, 'leaf'], [0.2, -1.4, 4.5, 1.3, 'leafDark']]
  for (const [x, n, h, s, c] of crowns) {
    const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position, seen = new Map<string, number>()
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), f = seen.get(key) ?? 0.75 + r() * 0.45
      seen.set(key, f); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.8, p.getZ(i) * f)
    }
    g.computeVertexNormals()
    tint(m, c, g.translate(x, h, -n))
  }
  return m
}

/** Small hatchback, length along x. */
function carModel(paint: Colour) {
  const m = new Kit()
  box(m, paint, -1.85, 1.85, -0.8, 0.8, 0.28, 0.82)
  const side = new THREE.Shape([[-1.75, 0.82], [1.0, 0.82], [0.45, 1.42], [-1.35, 1.46]].map(([x, h]) => new THREE.Vector2(x, h)))
  tint(m, 'glass', new THREE.ExtrudeGeometry(side, { depth: 1.4, bevelEnabled: false }).translate(0, 0, -0.7))
  box(m, paint, -1.38, 0.5, -0.72, 0.72, 1.42, 1.5)
  for (const x of [-1.15, 1.15]) for (const n of [-0.8, 0.8]) tint(m, 'black', new THREE.CylinderGeometry(0.3, 0.3, 0.18, 10).rotateX(Math.PI / 2).translate(x, 0.3, -n))
  for (const n of [-0.55, 0.55]) { box(m, 'white', 1.85, 1.87, n - 0.16, n + 0.16, 0.56, 0.7); box(m, 'red', -1.87, -1.85, n - 0.16, n + 0.16, 0.58, 0.74) }
  return m
}

export function parking(k: Kit) {
  const { outline } = PARKING
  // the ground, its bare patches and the worn track in from the lane
  patch(k, O.grass, outline, -0.03)
  patch(k, O.earth, [[714, 271], [725, 271], [717, 282], [713, 304], [706, 322], [694, 332], [672, 338], [625, 342], [625, 337], [670, 332], [688, 324], [700, 310], [706, 290]], -0.02)
  patch(k, O.earth, round(728, 299, 9, 14, 3), -0.018)
  patch(k, O.earth, round(704, 362, 20, 9, 4), -0.018)
  // the trees that stand on the ground itself keep their real size
  const r = seeded(31), spots: Spot[] = []
  for (const [px, py, scale] of [[762, 362, 1.1], [768, 378, 1.2], [757, 386, 1], [690, 381, 1], [702, 333, 1.35]]) {
    const [x, n] = sat(px, py); spots.push({ x, n, scale, turn: r() * 6.3 }); k.block(x - 0.3, x + 0.3, n - 0.3, n + 0.3)
  }
  k.copies(weak ? treeModel() : leafyTree(), spots)
  // a few parked cars, only to show the use and the scale: one row beside the track, one along the field wall
  const paints: Colour[] = ['white', 'steel', 'red', 'blue'], cars: Spot[][] = paints.map(() => [])
  const park = (p: Px, i: number, along: boolean) => {
    const [x, n] = sat(...p), a = along ? 0.85 : 1.9, b = along ? 1.9 : 0.85
    cars[i % 4].push({ x, n, turn: (along ? Math.PI / 2 : 0) + (i % 3 === 1 ? Math.PI : 0) })
    k.block(x - a, x + a, n - b, n + b)
  }
  ;[0, 1, 2, 4, 5, 7, 8].forEach((slot, i) => park([618 + slot * 7.6, 323], i, false))
  ;[0, 1, 3, 4].forEach((slot, i) => park([604.5, 300 + slot * 7.6], i + 1, true))
  paints.forEach((p, i) => k.copies(carModel(p), cars[i]))
}

