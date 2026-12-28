/** Real leaves and blades of grass, for computers with a graphics chip. Weak ones keep the simple lumps. */
import * as THREE from 'three'
import { Kit, type Spot } from '../kit'
import { seeded } from '../textures'
import { rod, tint, type Colour } from './common'

type Rand = () => number
/** One leaf, folded along its middle: two triangles, lit as part of a round crown. */
function leaf(out: number[], nor: number[], p: THREE.Vector3, away: THREE.Vector3, size: number, r: Rand) {
  const along = new THREE.Vector3(r() - 0.5, r() * 0.6 - 0.55, r() - 0.5).addScaledVector(away, 0.7).normalize()
  const side = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(along).normalize(), up = side.clone().cross(along)
  if (up.y < 0) { up.negate(); side.negate() }
  const tip = p.clone().addScaledVector(along, size), mid = p.clone().addScaledVector(along, size * 0.45).addScaledVector(up, size * 0.1)
  const a = mid.clone().addScaledVector(side, size * 0.24), b = mid.clone().addScaledVector(side, -size * 0.24)
  const n = up.multiplyScalar(0.8).addScaledVector(away, 0.6).normalize()
  for (const q of [p, a, tip, p, tip, b]) { out.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z) }
}
/** Crown of leaves in an egg shape, thicker towards the outside. Positions are x, height, z. */
export function crown(k: Kit, colours: Colour[], c: [number, number, number], radii: [number, number, number], count: number, size: number, r: Rand) {
  colours.forEach((colour) => {
    const pos: number[] = [], nor: number[] = []
    for (let i = 0; i < count / colours.length; i++) {
      const a = r() * 6.283, y = r() * 2 - 1, s = Math.sqrt(1 - y * y), away = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s)
      const d = Math.cbrt(0.25 + r() * 0.75) * (0.86 + 0.16 * Math.sin(a * 3 + y * 4))
      leaf(pos, nor, new THREE.Vector3(c[0] + away.x * d * radii[0], c[1] + away.y * d * radii[1], c[2] + away.z * d * radii[2]), away, size * (0.7 + r() * 0.6), r)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    tint(k, colour, g)
  })
}
/** Tree about 6 m high with branches. */
export function leafyTree(): Kit {
  const m = new Kit(), r = seeded(8)
  rod(m, 'trunk', [0, 0, 0], [0.06, 0.03, 1.8], 0.2, 9, 0.15); rod(m, 'trunk', [0.06, 0.03, 1.8], [0, 0, 3.7], 0.15, 8, 0.1)
  const crowns: [number, number, number, number][] = [[0, 0, 5, 1.9], [1.5, 0.5, 4.2, 1.4], [-1.4, -0.4, 4.3, 1.4], [0.2, -1.4, 4.5, 1.3]]
  for (const [x, n, h, s] of crowns) {
    rod(m, 'trunk', [0.03, 0, 2.4], [x * 0.8, n * 0.8, h], 0.09, 6, 0.03)
    for (let i = 0; i < 5; i++) { const a = r() * 6.3; rod(m, 'trunk', [x * 0.5, n * 0.5, 2.4 + (h - 2.4) * 0.6], [x + Math.cos(a) * s * 0.7, n + Math.sin(a) * s * 0.7, h + (r() - 0.3) * s * 0.7], 0.03, 4, 0.008) }
    crown(m, ['leaf', 'leafDark', 'leaf', 'leafLight'], [x, h, -n], [s, s * 0.8, s], Math.round(s * s * 420), 0.27, r)
  }
  return m
}
/** Grass standing on a lawn: square metres of blades, turned at random. */
export function lawn(k: Kit, x0: number, x1: number, n0: number, n1: number, blades: number, high: number, keep: (x: number, n: number) => boolean = () => true) {
  const r = seeded(77), m = new Kit()
  for (const colour of ['leaf', 'leafLight', 'leafDark'] as Colour[]) {
    const pos: number[] = [], nor: number[] = []
    for (let i = 0; i < blades / 3; i++) {
      const x = r() - 0.5, z = r() - 0.5, a = r() * 6.283, h = high * (0.35 + r() * r() * 0.9), w = 0.006 + r() * 0.006, bend = h * (0.2 + r() * 0.6)
      const dx = Math.cos(a) * w, dz = Math.sin(a) * w, bx = -Math.sin(a) * bend, bz = Math.cos(a) * bend
      const L = [x - dx, 0, z - dz], R = [x + dx, 0, z + dz], l = [x - dx * 0.7 + bx * 0.35, h * 0.6, z - dz * 0.7 + bz * 0.35], q = [x + dx * 0.7 + bx * 0.35, h * 0.6, z + dz * 0.7 + bz * 0.35], T = [x + bx, h, z + bz]
      pos.push(...L, ...R, ...q, ...L, ...q, ...l, ...l, ...q, ...T)
      for (let j = 0; j < 9; j++) nor.push(-bx * 2, 0.9, -bz * 2)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.normalizeNormals()
    tint(m, colour, g)
  }
  const spots: Spot[] = []
  for (let x = x0 + 0.5; x < x1; x++) for (let n = n0 + 0.5; n < n1; n++) if (keep(x, n)) spots.push({ x, n, h: 0, turn: Math.floor(r() * 4) * Math.PI / 2, scale: 0.96 + r() * 0.1 })
  k.copies(m, spots)
  for (const o of k.extra.slice(-m.meshes().length)) o.castShadow = false // the blades are too thin for the shadow picture
}
