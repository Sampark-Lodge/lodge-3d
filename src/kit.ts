/**
 * Building kit. Everything is written in plan metres (x, n, h; see layout.ts) and merged into one mesh per material.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Mat = THREE.Material
export interface Opening { a: number; b: number; h0: number; h1: number }
export interface Block { x0: number; x1: number; n0: number; n1: number }
export interface Spot { x: number; n: number; h?: number; turn?: number; scale?: number }

/** Plan position to 3D world. */
export const at = (x: number, n: number, h = 0) => new THREE.Vector3(x, h, -n)

export class Kit {
  private parts = new Map<Mat, THREE.BufferGeometry[]>()
  readonly extra: THREE.Object3D[] = []
  readonly blocks: Block[] = []

  /** Any geometry already in world space. */
  add(mat: Mat, g: THREE.BufferGeometry) {
    const f = g.index ? g.toNonIndexed() : g
    for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'uv'].includes(k)) f.deleteAttribute(k)
    if (!f.attributes.uv) f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2))
    const list = this.parts.get(mat)
    if (list) list.push(f); else this.parts.set(mat, [f])
  }
  /** Any geometry built around the origin (y up), then turned (radians, seen from above) and put in place. */
  put(mat: Mat, g: THREE.BufferGeometry, x: number, n: number, h: number, turn = 0) {
    this.add(mat, g.applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(x, h, -n)))
  }
  /** Stops walkers. */
  block(x0: number, x1: number, n0: number, n1: number) { this.blocks.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), n0: Math.min(n0, n1), n1: Math.max(n0, n1) }) }

  /** Upright box with UVs in metres. Set solid to stop walkers. */
  box(mat: Mat, x0: number, x1: number, n0: number, n1: number, h0: number, h1: number, solid = false) {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(h1 - h0), Math.abs(n1 - n0))
    g.translate((x0 + x1) / 2, (h0 + h1) / 2, -(n0 + n1) / 2)
    const p = g.attributes.position, q = g.attributes.normal, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(q.getY(i)) > 0.5) uv.setXY(i, p.getX(i), -p.getZ(i))
      else if (Math.abs(q.getX(i)) > 0.5) uv.setXY(i, -p.getZ(i), p.getY(i))
      else uv.setXY(i, p.getX(i), p.getY(i))
    }
    this.add(mat, g)
    if (solid) this.block(x0, x1, n0, n1)
  }

  private wall(alongX: boolean, low: Mat, high: Mat, a: number, b: number, c: number, thick: number, h0: number, h1: number, holes: Opening[]) {
    const cuts = [...holes].sort((p, q) => p.a - q.a)
    const piece = (p: number, q: number, u: number, v: number) => {
      if (q - p < 0.005 || v - u < 0.005) return
      const solid = u < h0 + 0.9 && u < 1 && v > h0 + 0.5
      const half = low === high ? [[c - thick / 2, c + thick / 2, low] as const] : [[c - thick / 2, c, low] as const, [c, c + thick / 2, high] as const]
      for (const [s, e, m] of half) if (alongX) this.box(m, p, q, s, e, u, v); else this.box(m, s, e, p, q, u, v)
      if (solid) { if (alongX) this.block(p, q, c - thick / 2, c + thick / 2); else this.block(c - thick / 2, c + thick / 2, p, q) }
    }
    let from = a
    for (const o of cuts) { piece(from, o.a, h0, h1); piece(o.a, o.b, h0, o.h0); piece(o.a, o.b, o.h1, h1); from = o.b }
    piece(from, b, h0, h1)
  }
  /** Wall running along x at n (its middle). `low` paints the side facing the lane (smaller n), `high` the garden side. Openings by x. */
  wallX(low: Mat, high: Mat, x0: number, x1: number, n: number, thick: number, h0: number, h1: number, holes: Opening[] = []) { this.wall(true, low, high, x0, x1, n, thick, h0, h1, holes) }
  /** Wall running along n at x (its middle). `low` paints the side facing the road (smaller x), `high` the far side. Openings by n. */
  wallN(low: Mat, high: Mat, n0: number, n1: number, x: number, thick: number, h0: number, h1: number, holes: Opening[] = []) { this.wall(false, low, high, n0, n1, x, thick, h0, h1, holes) }

  /** Round post or bar between two plan points [x, n, h]. */
  rod(mat: Mat, a: [number, number, number], b: [number, number, number], r: number, sides = 8) {
    const p = at(...a), q = at(...b), d = q.clone().sub(p)
    const g = new THREE.CylinderGeometry(r, r, d.length(), sides, 1, true)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2)
    this.add(mat, g)
  }
  /**
   * Flat four-sided panel, corners [x, n, h] in order around it. First edge (c0 to c1) is the first UV direction in metres,
   * c1 to c2 the second, so on ribbed sheets the ribs run from the first edge to the opposite edge. Roof sheets are two-sided.
   */
  panel(mat: Mat, c: [number, number, number][]) {
    const v = c.map((p) => at(...p)), u = v[1].clone().sub(v[0]).normalize()
    const nor = u.clone().cross(v[2].clone().sub(v[0])).normalize(), w = nor.clone().cross(u)
    if (nor.y < 0) { /* kept as given: order decides the lit side */ }
    const g = new THREE.BufferGeometry(), order = [0, 1, 2, 0, 2, 3]
    g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => v[i].toArray()), 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(order.flatMap(() => nor.toArray()), 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => { const d = v[i].clone().sub(v[0]); return [d.dot(u), d.dot(w)] }), 2))
    this.add(mat, g)
  }

  /** Many copies of one thing. The model is a Kit built around x = 0, n = 0, h = 0. */
  copies(model: Kit, spots: Spot[]) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
    for (const mesh of model.meshes()) {
      const many = new THREE.InstancedMesh(mesh.geometry, mesh.material, spots.length)
      spots.forEach((s, i) => many.setMatrixAt(i, m.compose(at(s.x, s.n, s.h ?? 0), q.setFromAxisAngle(up, s.turn ?? 0), new THREE.Vector3().setScalar(s.scale ?? 1))))
      many.castShadow = many.receiveShadow = true
      many.computeBoundingSphere()
      this.extra.push(many)
    }
  }
  meshes(): THREE.Mesh<THREE.BufferGeometry, Mat>[] {
    return [...this.parts].map(([mat, list]) => {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat)
      mesh.castShadow = !(mat as THREE.MeshStandardMaterial).transparent; mesh.receiveShadow = true
      return mesh
    })
  }
  group(): THREE.Group { const g = new THREE.Group(); g.add(...this.meshes(), ...this.extra); return g }
}

/** What each building file receives. `roof` holds everything hidden by "Lift the roof": roofs, skirts, ceilings, ceiling fans, lamps, trusses. */
export interface Site {
  base: Kit
  roof: Kit
  /** Parking ground and lane across the main road. */
  far: Kit
  /** Called on every frame while moving, with seconds since start. */
  tick: ((t: number) => void)[]
  /** Lamps switched on in the evening. Keep below 12 in total, no shadows. */
  lamps: THREE.PointLight[]
}
