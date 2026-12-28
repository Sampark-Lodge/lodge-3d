/** Plastic chairs, tables, fans. Models are built once and copied. */
import * as THREE from 'three'
import { Kit, at, type Site, type Spot } from '../kit'
import { B, G, PAL, type Color } from './common'

type V = [number, number, number] // x, n, h
/** Bar with a square-ish section between two points; bottom and top size may differ. */
function bar(kit: Kit, c: Color, a: V, b: V, wa: number, wb = wa) {
  const p = at(...a), q = at(...b), d = q.clone().sub(p)
  const g = new THREE.CylinderGeometry(wb * 0.707, wa * 0.707, d.length(), 4, 1, true)
  g.rotateY(Math.PI / 4)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
  g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2)
  G(kit, c, g)
}
/** Red moulded armchair facing +x (about 200 triangles). */
function chairModel() {
  const k = new Kit(), c: Color = 'chair'
  for (const s of [-1, 1]) {
    bar(k, c, [0.26, s * 0.27, 0], [0.19, s * 0.21, 0.44], 0.04, 0.055) // front leg
    bar(k, c, [-0.29, s * 0.26, 0], [-0.2, s * 0.2, 0.44], 0.04, 0.055) // back leg
    bar(k, c, [-0.2, s * 0.21, 0.43], [-0.27, s * 0.2, 0.84], 0.055, 0.04) // back post
    bar(k, c, [0.19, s * 0.23, 0.42], [0.17, s * 0.27, 0.65], 0.05) // arm support
    B(k, c, -0.24, 0.2, s * 0.245, s * 0.305, 0.635, 0.665)
  }
  B(k, c, -0.22, 0.23, -0.23, 0.23, 0.42, 0.455)
  // curved back: top rail in three pieces, low rail, upright ribs with slots between
  const arc = (n: number, h: number): V => [-0.215 - (h - 0.44) * 0.17 - 0.045 * (1 - (n / 0.2) ** 2), n, h]
  for (const [a, b] of [[-0.2, -0.07], [-0.07, 0.07], [0.07, 0.2]]) { bar(k, c, arc(a, 0.82), arc(b, 0.82), 0.075); bar(k, c, arc(a, 0.56), arc(b, 0.56), 0.04) }
  for (const n of [-0.12, -0.04, 0.04, 0.12]) bar(k, c, arc(n, 0.55), arc(n, 0.8), 0.035)
  return k
}
/** Red plastic dining table, long side along x. */
function tableModel() {
  const k = new Kit(), c: Color = 'chair'
  B(k, c, -0.72, 0.72, -0.4, 0.4, 0.71, 0.75)
  B(k, c, -0.6, 0.6, -0.3, 0.3, 0.66, 0.71)
  for (const sx of [-1, 1]) for (const sn of [-1, 1]) bar(k, c, [sx * 0.66, sn * 0.36, 0], [sx * 0.58, sn * 0.29, 0.71], 0.055, 0.08)
  return k
}
/** Collects places, then makes one copy set per model. */
export class Furniture {
  chairs: Spot[] = []; tables: Spot[] = []
  chair(x: number, n: number, turn: number, h = 0) { this.chairs.push({ x, n, h, turn }) }
  table(x: number, n: number, turn = 0) { this.tables.push({ x, n, turn }) }
  place(s: Site) {
    s.base.copies(chairModel(), this.chairs)
    s.base.copies(tableModel(), this.tables)
  }
}

/** Ceiling fans: rods and motors are fixed, blades are one instanced set that turns. */
export class Fans {
  private spots: V[] = []
  /** Blades at height h, hung from `from`. */
  add(s: Site, x: number, n: number, h: number, from: number) {
    this.spots.push([x, n, h])
    s.roof.rod(PAL, [x, n, h], [x, n, from], 0.015, 4) // uv 0,0: dark enough cell not needed
    const motor = new THREE.CylinderGeometry(0.1, 0.12, 0.1, 10); motor.translate(x, h + 0.01, -n)
    G(s.roof, 'maroon', motor)
    const cup = new THREE.CylinderGeometry(0.035, 0.065, 0.07, 8); cup.translate(x, from - 0.035, -n)
    G(s.roof, 'maroon', cup)
  }
  place(s: Site) {
    const k = new Kit()
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, g = new THREE.BoxGeometry(0.56, 0.008, 0.13)
      g.rotateX(0.12); g.translate(0.38, 0, 0); g.rotateY(a)
      G(k, 'maroon', g)
    }
    const m = k.meshes()[0]
    const many = new THREE.InstancedMesh(m.geometry, m.material, this.spots.length)
    const mat = new THREE.Matrix4()
    const turn = (t: number) => {
      this.spots.forEach(([x, n, h], i) => many.setMatrixAt(i, mat.makeRotationY(t * 7 + i * 1.7).setPosition(x, h, -n)))
      many.instanceMatrix.needsUpdate = true
    }
    turn(0); many.computeBoundingSphere(); many.receiveShadow = true
    s.roof.extra.push(many)
    s.tick.push(turn)
  }
}
