/** Wedding decoration: ceremony place in the marriage area, the couple's stage in the reception hall. Imagined: the owner's photos show both undecorated. Leave out the call in marriage.ts for the bare rooms. */
import * as THREE from 'three'
import { Kit, type Site } from '../kit'
import { RECEPTION as R } from '../layout'
import { M } from '../materials'
import { box, rod, tint, type Colour, type P } from '../outside/common'
import { seeded } from '../textures'
import type { Furniture } from './furniture'

/** Built around its own middle, with its back at n = 0. */
const STAGE = { x0: -2.45, x1: 2.45, n0: 0, n1: 1.62, h: 0.3 }, MID = (STAGE.x0 + STAGE.x1) / 2
/** Small blossom: turned at random and shaded like a ball, so that eight triangles look round. */
const flower = (k: Kit, c: Colour, [x, n, h]: P, r = 0.05) => {
  const g = new THREE.OctahedronGeometry(r * 1.12), p = g.attributes.position, q = g.attributes.normal
  for (let i = 0; i < p.count; i++) q.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r)
  g.normalizeNormals()
  tint(k, c, g.rotateX(x * 31 + n * 17).rotateY(h * 47 + x * 13).translate(x, h, -n))
}
/** Marigolds on a thread that sags between two points. */
function garland(k: Kit, a: P, b: P, sag: number, colours: Colour[] = ['marigold', 'marigold', 'marigold', 'cream']) {
  const long = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + sag * 0.8, count = Math.round(long / 0.085)
  for (let i = 0; i <= count; i++) { const t = i / count; flower(k, colours[i % colours.length], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)]) }
}
/** Hanging cloth in folds, along x. */
function cloth(k: Kit, c: Colour, x0: number, x1: number, n: number, h0: number, h1: number) {
  const g = new THREE.PlaneGeometry(x1 - x0, h1 - h0, Math.round((x1 - x0) / 0.06), 1), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26) * 0.035)
  g.computeVertexNormals()
  tint(k, c, g.rotateY(Math.PI).translate((x0 + x1) / 2, (h0 + h1) / 2, -n))
}

function stage(k: Kit) {
  const { x0, x1, n0, n1, h } = STAGE
  box(k, 'silk', x0, x1, n0, n1, 0, h); box(k, 'gold', x0 - 0.02, x1 + 0.02, n1, n1 + 0.02, h - 0.07, h + 0.005)
  box(k, 'silk', MID - 0.7, MID + 0.7, n1, n1 + 0.32, 0, 0.15)
  // backdrop: ivory cloth, red at the sides, gold frame
  cloth(k, 'ivory', x0 + 0.9, x1 - 0.9, n0 + 0.12, h, 2.75); cloth(k, 'silk', x0, x0 + 0.95, n0 + 0.17, h, 2.75); cloth(k, 'silk', x1 - 0.95, x1, n0 + 0.17, h, 2.75)
  for (const x of [x0, x1]) rod(k, 'gold', [x, n0 + 0.17, 0], [x, n0 + 0.17, 2.85], 0.04, 8)
  rod(k, 'gold', [x0, n0 + 0.17, 2.8], [x1, n0 + 0.17, 2.8], 0.04, 8)
  for (let i = 0; i < 4; i++) garland(k, [x0 + (x1 - x0) * i / 4, n0 + 0.27, 2.74], [x0 + (x1 - x0) * (i + 1) / 4, n0 + 0.27, 2.74], 0.32)
  for (const x of [x0 + 0.12, x0 + 0.42, x0 + 0.72, x1 - 0.72, x1 - 0.42, x1 - 0.12]) garland(k, [x, n0 + 0.27, 2.7], [x, n0 + 0.27, 1.1], 0)
  // ring of flowers behind the couple
  const r = seeded(19)
  for (let i = 0; i < 190; i++) { const a = i / 190 * Math.PI * 2, d = 0.98 + (r() - 0.5) * 0.2, c = (['white', 'white', 'rose', 'marigold', 'leaf'] as const)[Math.floor(r() * 5)]; flower(k, c, [MID + Math.cos(a) * d, n0 + 0.26 + r() * 0.06, 1.55 + Math.sin(a) * d], 0.055 + r() * 0.035) }
  // seat for two
  const s0 = n0 + 0.45, s1 = n0 + 1.05
  box(k, 'gold', MID - 0.85, MID + 0.85, s0, s1, h + 0.12, h + 0.26); box(k, 'silk', MID - 0.76, MID + 0.76, s0 + 0.08, s1 - 0.01, h + 0.26, h + 0.44)
  for (const u of [-0.8, 0.8]) for (const n of [s0 + 0.06, s1 - 0.06]) rod(k, 'gold', [MID + u, n, h], [MID + u, n, h + 0.14], 0.035, 6)
  for (const u of [-0.81, 0.81]) { box(k, 'gold', MID + u - 0.05, MID + u + 0.05, s0, s1, h + 0.26, h + 0.66); tint(k, 'gold', new THREE.CylinderGeometry(0.075, 0.075, s1 - s0 + 0.04, 8).rotateX(Math.PI / 2).translate(MID + u, h + 0.68, -(s0 + s1) / 2)) }
  for (const u of [-0.4, 0.4]) {
    const back = (w: number, t: number) => { const o = new THREE.Shape(); o.moveTo(-w, 0); o.lineTo(w, 0); o.lineTo(w, t * 0.7); o.quadraticCurveTo(w * 0.7, t, 0, t); o.quadraticCurveTo(-w * 0.7, t, -w, t * 0.7); return o }
    tint(k, 'gold', new THREE.ExtrudeGeometry(back(0.4, 0.92), { depth: 0.07, bevelEnabled: false, curveSegments: 6 }).toNonIndexed().translate(MID + u, h + 0.26, -(s0 + 0.07)))
    tint(k, 'silk', new THREE.ExtrudeGeometry(back(0.32, 0.8), { depth: 0.04, bevelEnabled: false, curveSegments: 6 }).toNonIndexed().translate(MID + u, h + 0.3, -(s0 + 0.11)))
  }
  // tall brass lamps and flower urns at the front corners
  for (const x of [x0 + 0.35, x1 - 0.35]) {
    rod(k, 'gold', [x, n1 - 0.3, h], [x, n1 - 0.3, h + 0.06], 0.14, 10); rod(k, 'gold', [x, n1 - 0.3, h], [x, n1 - 0.3, h + 0.6], 0.03, 6); rod(k, 'gold', [x, n1 - 0.3, h + 0.6], [x, n1 - 0.3, h + 0.8], 0.06, 8, 0.15)
    for (let i = 0; i < 42; i++) { const a = r() * 6.3, b = r() * 1.4, d = 0.22 + r() * 0.05; flower(k, (['white', 'rose', 'marigold', 'leaf'] as const)[Math.floor(r() * 4)], [x + Math.cos(a) * Math.sin(b) * d, n1 - 0.3 + Math.sin(a) * Math.sin(b) * d, h + 0.8 + Math.cos(b) * d], 0.06) }
  }
}

/** Banana plant tied up at a corner of the ceremony place. */
function banana(k: Kit, x: number, n: number, seed: number) {
  const r = seeded(seed)
  rod(k, 'leafLight', [x, n, 0], [x, n, 2.1], 0.075, 8, 0.05)
  tint(k, 'potPale', new THREE.CylinderGeometry(0.2, 0.15, 0.22, 10).translate(x, 0.11, -n))
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.28 + r(), long = 0.75 + r() * 0.35, g = new THREE.PlaneGeometry(long, 0.27, 5, 2), p = g.attributes.position
    for (let j = 0; j < p.count; j++) { const t = p.getX(j) / long + 0.5, w = p.getY(j); p.setXYZ(j, t * long * 0.85, Math.sin(t * 2.3) * 0.5 - t * t * 0.35 + Math.abs(w) * 0.35, w * Math.sin(0.35 + t * 2.6)) }
    const back = g.clone(); back.setIndex([...back.index!.array].reverse())
    for (const q of [g, back]) { q.computeVertexNormals(); tint(k, i % 2 ? 'leaf' : 'leafLight', q.rotateY(a).translate(x, 2.02, -n)) }
  }
  k.block(x - 0.2, x + 0.2, n - 0.2, n + 0.2)
}

/** Ceremony place on the alpana: four banana plants, garlands, the fire, low seats and water pots. */
function ceremony(k: Kit) {
  const a = 2.75, b = 7.25, c = 17.25, d = 21.1, top = 2.3
  ;[[a, c], [b, c], [a, d], [b, d]].forEach(([x, n], i) => banana(k, x, n, 40 + i))
  for (const [p, q] of [[[a, c, top], [b, c, top]], [[a, d, top], [b, d, top]], [[a, c, top], [a, d, top]], [[b, c, top], [b, d, top]]] as [P, P][]) {
    garland(k, p, q, 0.3)
    for (let i = 1; i < 12; i++) { const t = i / 12; k.add(M.lamp, new THREE.OctahedronGeometry(0.022).translate(p[0] + (q[0] - p[0]) * t, p[2] + 0.1 - 0.5 * t * (1 - t), -(p[1] + (q[1] - p[1]) * t))) }
  }
  // fire place
  const x = 5, n = 19
  box(k, 'brickRed', x - 0.3, x + 0.3, n - 0.3, n + 0.3, 0.02, 0.16); box(k, 'black', x - 0.22, x + 0.22, n - 0.22, n + 0.22, 0.16, 0.17)
  for (let i = 0; i < 4; i++) rod(k, 'trunk', [x - 0.17, n - 0.12 + i * 0.08, 0.2], [x + 0.17, n - 0.1 + i * 0.07, 0.22], 0.02, 5)
  for (const [u, w, h, s] of [[0, 0, 0.42, 0.1], [0.08, 0.05, 0.32, 0.07], [-0.07, -0.06, 0.34, 0.07]]) { const g = new THREE.ConeGeometry(s, h, 6); tint(k, 'marigold', g.translate(x + u, 0.2 + h / 2, -(n + w))) }
  // low wooden seats for the couple, facing the fire
  for (const u of [-0.42, 0.42]) { box(k, 'trunk', x + u - 0.3, x + u + 0.3, n + 0.75, n + 1.2, 0.04, 0.1); box(k, 'silk', x + u - 0.27, x + u + 0.27, n + 0.78, n + 1.17, 0.1, 0.12) }
  // brass pots with mango leaves and a coconut
  for (const [u, w] of [[-0.75, -0.55], [0.75, -0.55]]) {
    const g = new THREE.SphereGeometry(0.13, 10, 7).scale(1, 0.85, 1); tint(k, 'gold', g.translate(x + u, 0.13, -(n + w)))
    rod(k, 'gold', [x + u, n + w, 0.21], [x + u, n + w, 0.27], 0.06, 8, 0.085)
    for (let i = 0; i < 5; i++) { const t = i / 5 * 6.28; rod(k, 'leaf', [x + u, n + w, 0.26], [x + u + Math.cos(t) * 0.16, n + w + Math.sin(t) * 0.16, 0.36], 0.03, 3, 0.004) }
    tint(k, 'leafLight', new THREE.SphereGeometry(0.075, 8, 6).translate(x + u, 0.35, -(n + w)))
  }
  k.block(x - 0.85, x + 0.85, n - 0.7, n + 1.2)
}

export function wedding(s: Site, f: Furniture) {
  const k = s.base
  ceremony(k)
  // the couple's stage before the brick wall of the big hall, guests looking at it; the way from the main door to the lobby stays free
  const x0 = 10.9, back = 14.28, model = new Kit()
  stage(model); k.copies(model, [{ x: x0, n: back, h: R.floor, turn: Math.PI }])
  k.block(x0 + STAGE.x0, x0 + STAGE.x1, back - STAGE.n1, back); k.block(x0 - 0.7, x0 + 0.7, back - STAGE.n1 - 0.32, back)
  box(k, 'silk', x0 - 0.65, x0 + 0.65, 9.9, back - STAGE.n1 - 0.32, R.floor + 0.001, R.floor + 0.008)
  // red carpet from the garden, guests on both sides of it
  box(k, 'silk', 4.35, 5.65, 21.3, 23.4, 0.013, 0.02)
  const seat = (x: number, n: number, turn: number, h = 0) => { f.chair(x, n, turn, h); k.block(x - 0.24, x + 0.24, n - 0.24, n + 0.24) }
  for (const n of [21.95, 22.75]) for (const x of [2.05, 2.7, 3.35, 4.0, 6.0, 6.65, 7.3]) seat(x, n, -Math.PI / 2)
  for (const x of [0.75, 1.5]) for (const n of [17.7, 18.35, 19.0, 19.65, 20.3]) seat(x, n, 0)
  for (const n of [10.35, 11.15]) for (const u of [1.05, 1.7, 2.35]) for (const s of [-1, 1]) seat(x0 + s * u, n, Math.PI / 2, R.floor)
  // garlands along the garden side
  for (const [a, b] of [[0.45, 2.62], [2.62, 4.8], [4.8, 7.02], [7.02, 9.25]]) garland(k, [a, 23.3, 3.3], [b, 23.3, 3.3], 0.4)
  for (const x of [0.45, 4.8, 9.25]) for (let i = 0; i < 16; i++) flower(k, i % 3 ? 'marigold' : 'cream', [x + Math.cos(i * 1.3) * 0.09, 23.3 + Math.sin(i * 1.3) * 0.09, 1.2 + i * 0.13])
}
