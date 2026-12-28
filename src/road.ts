/** The broken road between the islands, which puts itself together. */
import * as THREE from 'three'
import { Kit } from './kit'
import { ROAD, roadHeight, roadPoints } from './layout'
import { O } from './outside/common'
import { seeded } from './textures'

/** Pieces of torn-out road. `show(0..1)`: they rise from below, one after the other, from the lodge to the parking. */
export function brokenRoad() {
  const long = roadPoints.reduce<number[]>((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - roadPoints[i - 1][0], p[1] - roadPoints[i - 1][1]) : 0], []), all = long.at(-1)!
  const spot = (d: number) => { let i = 1; while (i < long.length - 1 && long[i] < d) i++; const f = (d - long[i - 1]) / (long[i] - long[i - 1]), a = roadPoints[i - 1], b = roadPoints[i]; return { x: a[0] + (b[0] - a[0]) * f, n: a[1] + (b[1] - a[1]) * f, h: roadHeight(a[2] + (b[2] - a[2]) * f) } }
  const count = Math.round(all / 2.3), piece = all / count, r = seeded(64), kinds = 4, group = new THREE.Group()
  const model = () => {
    const m = new Kit(), outline: THREE.Vector2[] = [], half = piece / 2 - 0.03
    for (let i = 0; i < 4; i++) outline.push(new THREE.Vector2(-half - r() * 0.05 + 0.1 * r(), -ROAD.half + i / 4 * ROAD.half * 2 + (i ? 0 : r() * 0.5)))
    for (let i = 0; i < 4; i++) outline.push(new THREE.Vector2(-half + i / 4 * half * 2, ROAD.half - r() * 0.55))
    for (let i = 0; i < 4; i++) outline.push(new THREE.Vector2(half + r() * 0.05 - 0.1 * r(), ROAD.half - i / 4 * ROAD.half * 2 - (i ? 0 : r() * 0.5)))
    for (let i = 0; i < 4; i++) outline.push(new THREE.Vector2(half - i / 4 * half * 2, -ROAD.half + r() * 0.55))
    m.add(O.asphalt, new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: 0.16, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.16, 0))
    const g = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), p = g.attributes.position, bump = r() * 9
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.16 * Math.sin(x * 6 + bump) * Math.cos(z * 5 + y * 4 + bump); p.setXYZ(i, x * (half + 0.12) * f, y * (0.9 + 0.5 * Math.sin(x * 4 + z * 5 + bump)) - 0.14, z * (ROAD.half - 0.12) * f) }
    g.computeVertexNormals(); m.add(O.soil, g)
    return m.meshes()
  }
  const place = Array.from({ length: count }, (_, i) => {
    const a = spot((i + 0.02) * piece), b = spot((i + 0.98) * piece), turn = Math.atan2(b.n - a.n, b.x - a.x), pitch = Math.atan2(b.h - a.h, Math.hypot(b.x - a.x, b.n - a.n))
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), pitch))
    return { p: new THREE.Vector3((a.x + b.x) / 2, (a.h + b.h) / 2 - 0.02, -(a.n + b.n) / 2), q, loose: new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 1.6, (r() - 0.5) * 2, (r() - 0.5) * 1.6)), side: (r() - 0.5) * 9, drop: 14 + r() * 12 }
  })
  const sets = Array.from({ length: kinds }, (_, j) => { const mine = place.filter((_, i) => i % kinds === j); return { mine, meshes: model().map((m) => { const o = new THREE.InstancedMesh(m.geometry, m.material, mine.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; group.add(o); return o }) } })
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1)
  group.visible = false
  return { group, show(t: number) {
    group.visible = t > 0
    for (const { mine, meshes } of sets) mine.forEach((o, i) => {
      const at = place.indexOf(o) / count, f = Math.min(1, Math.max(0, (t - at * 0.65) / 0.35)), e = (1 - f) ** 3
      m.compose(v.copy(o.p).add(new THREE.Vector3(o.side * e, -o.drop * e, o.side * e)), q.copy(o.q).multiply(new THREE.Quaternion().slerp(o.loose, e)), f > 0 ? one : new THREE.Vector3(0, 0, 0))
      for (const x of meshes) { x.setMatrixAt(i, m); x.instanceMatrix.needsUpdate = true }
    })
  } }
}
