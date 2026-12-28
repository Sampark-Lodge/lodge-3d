/** The floating islands: ground ripped out of the earth, and the miniature neighbourhood (one tenth of real size, so the lodge towers over it). */
import * as THREE from 'three'
import { Kit, type Site, type Spot } from '../kit'
import { ISLAND, PARKING_ISLAND, onRoad, onParking, type Island } from '../layout'
import { weak } from '../device'
import { crown } from './leaves'
import { paint, seeded } from '../textures'
import { box, rod, tint, O, type Colour, type P } from './common'

const TURN = Math.PI * 2
/** Broken soil and stone; the layers come from the colours of the corners. */
const cliff = (() => {
  const map = paint(512, 512, [1, 1], (g) => {
    const r = seeded(15); g.fillStyle = '#c9c4bd'; g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5200; i++) { const v = 95 + r() * 160, s = 1 + r() * r() * 11; g.fillStyle = `rgba(${v},${v * 0.96},${v * 0.9},${0.12 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, s * (1 + r()), s * 0.6, r() * 3, 0, 7); g.fill() }
    for (let i = 0; i < 120; i++) { let x = r() * 512, y = r() * 512; g.strokeStyle = `rgba(35,25,18,${0.2 + r() * 0.4})`; g.lineWidth = 0.7 + r() * 2.2; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 46; y += r() * 26 - 8; g.lineTo(x, y) } g.stroke() }
  })
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, metalness: 0 })
})()

export function island(k: Kit, o: Island, seed: number) {
  const r = seeded(seed), steps = 200, rows = 20, wave = Array.from({ length: 9 }, () => r() * 7)
  const edge = Array.from({ length: steps }, (_, i) => { const a = i / steps * TURN; return { a, r: o.radius(a) } })
  // turf on top
  const top = new THREE.Shape(edge.map(({ a, r: d }) => new THREE.Vector2(o.x + Math.cos(a) * d, o.n + Math.sin(a) * d)))
  k.add(O.field, new THREE.ShapeGeometry(top).rotateX(-Math.PI / 2).translate(0, -0.07, 0))
  // torn side: dark topsoil, clay, then stone, ending in uneven fangs
  const pos: number[] = [], uv: number[] = [], col: number[] = [], index: number[] = [], c = new THREE.Color(), d = new THREE.Color()
  const layers: [number, string][] = [[0, '#4d5a2c'], [0.25, '#3d2c1f'], [1.3, '#4c3625'], [2.2, '#735440'], [4.6, '#6b5646'], [6.2, '#786b5e'], [14, '#5f5952'], [40, '#47433f']]
  const lump = (a: number, t: number) => Math.sin(a * 5 + wave[0] + t * 4) * 0.4 + Math.sin(a * 11 + wave[1] - t * 9) * 0.32 + Math.sin(a * 23 + wave[2] + t * 17) * 0.2 + Math.sin(a * 41 + wave[3] - t * 23) * 0.14
  const deep = (a: number) => 0.72 + 0.2 * Math.sin(a * 2 + wave[4]) + 0.16 * Math.sin(a * 5 + wave[5]) + 0.14 * Math.sin(a * 9 + wave[6]) + 0.07 * Math.sin(a * 19 + wave[7])
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= steps; i++) {
    const { a, r: e } = edge[i % steps], t = (j / rows) ** 1.7, jitter = i % steps === 0 ? 0 : (r() - 0.5)
    const f = j === 0 ? 1 : (1 - t ** 1.25) * (1 + lump(a, t) * 0.2 * Math.min(1, t * 5)) - 0.012 * Math.min(1, j / 2) + jitter * 0.022
    const h = j === 0 ? -0.07 : -t * o.depth * (0.35 + 0.65 * deep(a)) * 1.25 - 0.3 + jitter * 0.35
    pos.push(o.x + Math.cos(a) * e * f, h, -(o.n + Math.sin(a) * e * f)); uv.push(i / steps * 26, h / 7 + Math.sin(a * 3) * 0.2)
    const y = Math.max(0, -h - 0.07 + Math.sin(a * 6 + 1) * 0.35 * Math.min(1, j)), l = Math.max(1, layers.findIndex(([q]) => q > y)), [q0, c0] = layers[l - 1], [q1, c1] = layers[l]
    c.set(c0).lerp(d.set(c1), Math.min(1, (y - q0) / (q1 - q0))).multiplyScalar(0.92 + r() * 0.4); col.push(c.r, c.g, c.b)
    if (i < steps && j < rows) { const p = j * (steps + 1) + i, q = p + steps + 1; index.push(p, q, q + 1, p, q + 1, p + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  // triangles run downwards while the angle grows to the left: lit side outwards
  g.setIndex(index); g.computeVertexNormals()
  const side = new THREE.Mesh(g, cliff); side.castShadow = side.receiveShadow = true; k.extra.push(side)
  // torn roots, hanging turf and stones along the edge
  for (let i = 0; i < 110; i++) {
    const a = r() * TURN, e = o.radius(a), long = 0.8 + r() * r() * 4.5, thick = 0.02 + long * 0.016
    let p: P = [o.x + Math.cos(a) * (e - 0.35), o.n + Math.sin(a) * (e - 0.35), -0.35 - r() * 1.3]
    for (let j = 0; j < 4; j++) {
      const out = j === 0 ? 0.55 : (r() - 0.35) * 0.3, bend = (r() - 0.5) * 0.5
      const q: P = [p[0] + Math.cos(a) * out - Math.sin(a) * bend, p[1] + Math.sin(a) * out + Math.cos(a) * bend, p[2] - long / 4 * (j === 0 ? 0.5 : 1)]
      rod(k, i % 3 ? 'root' : 'rootPale', p, q, thick * (1 - j * 0.22), 4, thick * (0.8 - j * 0.24)); p = q
    }
  }
  for (let i = 0; i < 260; i++) {
    const a = r() * TURN, e = o.radius(a) - 0.1 + r() * 0.12
    tint(k, r() > 0.5 ? 'leafDark' : 'leaf', new THREE.TetrahedronGeometry(0.16 + r() * 0.3).scale(1, 0.7, 1).rotateY(r() * 6).translate(o.x + Math.cos(a) * e, -0.1 - r() * 0.22, -(o.n + Math.sin(a) * e)))
  }
}

/** Lumps of earth and stone that broke off and drift beside the edge. */
function debris(k: Kit, o: Island, count: number, seed: number) {
  const r = seeded(seed)
  const lump = (mat: THREE.Material, turf: boolean) => {
    const m = new Kit(), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.8 + 0.2 * Math.sin(x * 5 + y * 3) + 0.16 * Math.sin(z * 7 - y * 6) + 0.08 * Math.sin(x * 13 + z * 11)
      p.setXYZ(i, x * f, turf && y > 0.3 ? 0.3 : y * f * 1.25, z * f)
    }
    g.computeVertexNormals(); m.add(mat, g)
    if (turf) m.add(O.field, new THREE.CylinderGeometry(0.86, 0.8, 0.07, 11).translate(0, 0.33, 0))
    return m
  }
  const spots = (n: number, big: number): Spot[] => Array.from({ length: n }, () => { const a = r() * TURN, s = 0.15 + r() ** 2.5 * big, d = o.radius(a) + 1.5 + s + r() * r() * 13; return { x: o.x + Math.cos(a) * d, n: o.n + Math.sin(a) * d, h: -1.5 - r() * 15, turn: r() * 6, scale: s } })
  const clear = (l: Spot[]) => l.filter((s) => ![0, 5, -5].some((q) => onRoad(s.x, s.n + q)))
  k.copies(lump(O.soil, true), clear(spots(Math.round(count * 0.3), 1.9))); k.copies(lump(O.stone, false), clear(spots(Math.round(count * 0.7), 1.3)))
}

// ---- miniature neighbourhood: models in real metres, placed at one tenth
export const TINY = 0.1
function houseModel(wall: Colour, trim: Colour, w: number, d: number, floors: number) {
  const m = new Kit(), h = floors * 3.2
  box(m, wall, -w / 2, w / 2, -d / 2, d / 2, -0.6, h)
  box(m, trim, -w / 2 - 0.3, w / 2 + 0.3, -d / 2 - 0.3, d / 2 + 0.3, h, h + 0.4)
  for (let f = 0; f < floors; f++) for (const u of [-0.28, 0.02, 0.3]) {
    for (const s of [-1, 1]) {
      box(m, 'dark', u * w - 0.5, u * w + 0.5, s * d / 2 - 0.05, s * d / 2 + 0.05, f * 3.2 + 1, f * 3.2 + 2.3)
      box(m, 'dark', s * w / 2 - 0.05, s * w / 2 + 0.05, u * d - 0.5, u * d + 0.5, f * 3.2 + 1, f * 3.2 + 2.3)
    }
  }
  return m
}
function tinyTree() {
  const m = new Kit()
  if (!weak) { // small, but with leaves
    const r = seeded(4); rod(m, 'trunk', [0, 0, -0.5], [0, 0, 4.4], 0.35, 5, 0.2)
    crown(m, ['leaf', 'leafDark'], [0, 6, 0], [2.7, 2.3, 2.7], 100, 1.5, r); crown(m, ['leafDark', 'leaf'], [1.3, 4.8, 0.5], [1.9, 1.5, 1.9], 50, 1.3, r); crown(m, ['leaf', 'leafLight'], [-1.3, 4.9, -0.6], [1.9, 1.5, 1.9], 50, 1.3, r)
    return m
  }
  rod(m, 'trunk', [0, 0, -0.5], [0, 0, 4], 0.35, 4)
  for (const [x, y, z, s, c] of [[0, 6, 0, 2.7, 'leaf'], [1.5, 4.8, 0.6, 1.8, 'leafDark'], [-1.4, 4.9, -0.7, 1.9, 'leafDark']] as [number, number, number, number, Colour][]) tint(m, c, new THREE.IcosahedronGeometry(s, 0).translate(x, y, z))
  return m
}
/** Scatter houses and trees at one tenth size wherever `free` allows it. */
export function town(k: Kit, o: Island, free: (x: number, n: number) => boolean, houses: number, trees: number, seed: number) {
  const r = seeded(seed)
  const kinds = [houseModel('dustyPink', 'greyHouse', 8, 9, 2), houseModel('dustyBlue', 'concrete', 7, 7, 3), houseModel('dustyGreen', 'greyHouse', 8, 9, 2), houseModel('oldWall', 'tileRoof', 10, 7, 1), houseModel('dustyCream', 'concrete', 9, 8, 2), houseModel('greyHouse', 'tileRoof', 12, 6, 1)]
  const at: [number, number][] = []
  const find = (gap: number): Spot | null => {
    for (let i = 0; i < 60; i++) {
      const a = r() * TURN, f = Math.sqrt(0.2 + r() * 0.8) * (o.radius(a) - 1.2), x = o.x + Math.cos(a) * f, n = o.n + Math.sin(a) * f
      if (!free(x, n) || at.some(([p, q]) => Math.hypot(p - x, q - n) < gap)) continue
      at.push([x, n]); return { x, n, h: -0.05, turn: Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.2, scale: TINY }
    }
    return null
  }
  const take = (count: number, gap: number) => Array.from({ length: count }, () => find(gap)).filter((s) => s !== null)
  for (const m of kinds) k.copies(m, take(Math.round(houses / kinds.length), 1.15))
  k.copies(tinyTree(), take(trees, 0.5).map((s) => ({ ...s, scale: TINY * (0.8 + r() * 0.5) })))
}

export function lodgeIsland(s: Site) {
  const k = s.base, o = ISLAND
  island(k, o, 4)
  debris(k, o, 46, 9)
  // worn earth from the small gate to the place where the road to the parking begins
  k.box(O.earth, -9.2, -1.6, -1.2, 3.6, -0.2, -0.045)
  // broken water pipes and cables sticking out of the soil
  for (const [a, h, thick] of [[3.35, -1.5, 0.22], [4.3, -1.1, 0.12], [5.6, -1.7, 0.2], [2.5, -1.3, 0.14]]) {
    const d = o.radius(a), p = (e: number, q: number): P => [o.x + Math.cos(a) * e, o.n + Math.sin(a) * e, q]
    rod(k, 'concrete', p(d - 3, h), p(d + 0.7, h - 0.12), thick, 9); rod(k, 'black', p(d + 0.62, h - 0.117), p(d + 0.71, h - 0.12), thick * 0.8, 9, 0.01)
  }
  // the real roads, one tenth as wide
  k.box(O.asphalt, -6.3, -5.68, -4, 38, -0.1, -0.045); k.box(O.asphalt, -6.3, 38, -6.9, -6.5, -0.1, -0.044)
  const lodge = (x: number, n: number, m: number) => x > -1.6 - m && x < 34 + m && n > -3.9 - m && n < 34.4 + m
  town(k, o, (x, n) => !lodge(x, n, 0.9) && !(x < 0 && n > -2.2 && n < 4.6) && !(x > -7 && x < -5 && n > -8) && !(n > -7.6 && n < -5.8), 96, 460, 12)
}
export function parkingIsland(k: Kit) {
  island(k, PARKING_ISLAND, 7)
  debris(k, PARKING_ISLAND, 34, 23)
  const near = (x: number, n: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => onParking(x + a, n + b) || onRoad(x + a * 3.4, n + b * 3.4))
  town(k, PARKING_ISLAND, (x, n) => !near(x, n) && !(x > -73 && n < -20 && n > -31), 44, 260, 18)
}
