/** Materials and small shapes shared by the outside files. */
import * as THREE from 'three'
import { at, type Kit } from '../kit'
import { weak } from '../device'
import { M } from '../materials'
import { paint, speckle } from '../textures'

export type P = [number, number, number] // x, n, h

/** Outdoor paints: deeper than the shared ones, which wash out in full sun. */
const deeper = (m: THREE.MeshStandardMaterial, color: string) => { const c = m.clone(); c.color.set(color); return c }
export const O = {
  yellow: deeper(M.yellow, '#f0cf08'), pink: deeper(M.pink, '#ec6470'), paleMint: deeper(M.paleMint, '#cbdcc2'), brick: deeper(M.oldBrick, '#c4bcb2'), blueSheet: Object.assign(deeper(M.blueSheet, '#1a44a4'), { roughness: 0.75, metalness: 0, envMapIntensity: 0.5 }), asphalt: deeper(M.asphalt, '#c4c0ba'),
  soil: deeper(M.earth, '#5a4433'), stone: deeper(M.earth, '#75695e'),
  cement: deeper(M.cement, '#8d8981'), earth: deeper(M.earth, '#8f7d64'), grass: deeper(M.grass, '#ffffff'), field: deeper(M.grass, '#93ad7c'),
}

/** All small single-colour things share one material: the UVs point at a square of this palette. */
const COLOURS = {
  gate: '#7c1b14', gateDark: '#4e1612', bar: '#6e2a1e', barLight: '#a24a3c', rose: '#dd8278', greyPlinth: '#8791a0', dark: '#23282b', white: '#eeeeea',
  pipe: '#b9bdbd', steel: '#8f9496', truss: '#e3d27e', yellow: '#f0d71a', blue: '#1d559c', skyBlue: '#2474bc', glass: '#33474f', frost: '#cfdde6',
  leaf: '#4f7a2c', leafDark: '#355c24', leafLight: '#86a83a', trunk: '#75644f', pot: '#a8603e', potPale: '#c9b49a', marigold: '#f29a10', croton: '#a83a24',
  stone: '#a6a49c', drain: '#2e302c', kerb: '#989289', box: '#bbb9a8', boxDark: '#8b8a7c', red: '#b82a22', pink: '#ee9cae', pinkDark: '#a8416a',
  cream: '#e6cf72', paleBlue: '#8fb4d6', greenBuilding: '#8fd07a', greyHouse: '#b7b5ad', whiteHouse: '#dedcd4', maroon: '#8e3038', green: '#3d9a50', concrete: '#a7a39a', black: '#17171a', door: '#e7c27a', pond: '#2b4152', gold: '#c79a34', silk: '#a01428', ivory: '#f3e8d2', brickRed: '#9a4a34', root: '#4b3727', rootPale: '#7b6249', tileRoof: '#8d5a45', oldWall: '#c9c2b4', dustyPink: '#c79a90', dustyBlue: '#93a5b0', dustyGreen: '#9fae8c', dustyCream: '#cfbf97',
}
export type Colour = keyof typeof COLOURS
const names = Object.keys(COLOURS) as Colour[]
const palette = paint(64, 64, [1, 1], (g) => { names.forEach((k, i) => { g.fillStyle = COLOURS[k]; g.fillRect((i % 8) * 8, Math.floor(i / 8) * 8, 8, 8) }) })
palette.flipY = false
export const swatch = new THREE.MeshStandardMaterial({ map: palette, roughness: 0.65, metalness: 0.05 })
/** Leaves and petals, cloth and brass behave differently in light; `through` is the share of light that passes to the other side. */
const thin = (roughness: number, through: number, side: THREE.Side = THREE.DoubleSide) => Object.assign(new THREE.MeshStandardMaterial({ map: palette, roughness, side }), { userData: { through } })
const foliage = thin(0.5, 0.45), petals = thin(0.7, 0.4), cloth = thin(0.85, 0.22), metal = new THREE.MeshStandardMaterial({ map: palette, roughness: 0.3, metalness: 1 })
const SPECIAL: Partial<Record<Colour, THREE.Material>> = { leaf: foliage, leafDark: foliage, leafLight: foliage, croton: foliage, marigold: petals, rose: petals, silk: cloth, ivory: cloth, gold: metal, steel: metal }

/** Any geometry around the world origin in one palette colour. */
export function tint(k: Kit, c: Colour, g: THREE.BufferGeometry) {
  const i = names.indexOf(c), n = g.attributes.position.count, uv = new Float32Array(n * 2)
  for (let j = 0; j < n; j++) { uv[j * 2] = ((i % 8) + 0.5) / 8; uv[j * 2 + 1] = (Math.floor(i / 8) + 0.5) / 8 }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  k.add((!weak && SPECIAL[c]) || swatch, g)
}
export function box(k: Kit, c: Colour, x0: number, x1: number, n0: number, n1: number, h0: number, h1: number) {
  tint(k, c, new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(h1 - h0), Math.abs(n1 - n0)).translate((x0 + x1) / 2, (h0 + h1) / 2, -(n0 + n1) / 2))
}
export function rod(k: Kit, c: Colour, a: P, b: P, r: number, sides = 4, r2 = r) {
  const p = at(...a), q = at(...b), d = q.clone().sub(p)
  const g = new THREE.CylinderGeometry(r2, r, d.length(), sides, 1, true)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
  tint(k, c, g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2))
}
/** One unbroken pipe through all points: rounded bends with a sleeve before and after each, closed ends. */
export function pipe(k: Kit, c: Colour, pts: P[], r: number, sides = 8, bend = r * 1.7) {
  const p = pts.map((q) => at(...q)), rings: { o: THREE.Vector3; d: THREE.Vector3; r: number }[] = []
  const ring = (o: THREE.Vector3, d: THREE.Vector3, w = r) => rings.push({ o: o.clone(), d: d.clone().normalize(), r: w })
  const sleeve = (o: THREE.Vector3, d: THREE.Vector3) => { for (const [s, w] of [[-0.45, r], [-0.4, r * 1.14], [0.4, r * 1.14], [0.45, r]]) ring(o.clone().addScaledVector(d, s * r), d, w) }
  const last = p.length - 1, way = (i: number) => p[i + 1].clone().sub(p[i]).normalize()
  ring(p[0], way(0), 0); ring(p[0], way(0))
  for (let i = 1; i < last; i++) {
    const a = way(i - 1), b = way(i), cut = Math.min(bend, p[i].distanceTo(p[i - 1]) * 0.45, p[i].distanceTo(p[i + 1]) * 0.45)
    const from = p[i].clone().addScaledVector(a, -cut), to = p[i].clone().addScaledVector(b, cut)
    sleeve(from, a)
    for (const t of [0.2, 0.4, 0.6, 0.8]) ring(from.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p[i], 2 * t * (1 - t)).addScaledVector(to, t * t), a.clone().lerp(b, t))
    sleeve(to, b)
  }
  ring(p[last], way(last - 1)); ring(p[last], way(last - 1), 0)
  // the rings are carried along without twisting
  const side = new THREE.Vector3(Math.abs(rings[0].d.y) > 0.9 ? 1 : 0, Math.abs(rings[0].d.y) > 0.9 ? 0 : 1, 0), pos: number[] = [], nor: number[] = [], uv: number[] = [], index: number[] = []
  rings.forEach((q, i) => {
    side.addScaledVector(q.d, -side.dot(q.d)).normalize(); const up = q.d.clone().cross(side)
    for (let j = 0; j <= sides; j++) {
      const w = j / sides * Math.PI * 2, n = side.clone().multiplyScalar(Math.cos(w)).addScaledVector(up, Math.sin(w))
      pos.push(...q.o.clone().addScaledVector(n, q.r).toArray()); nor.push(...(q.r ? n : i ? q.d : q.d.clone().negate()).toArray()); uv.push(j / sides, i / rings.length)
      if (i && j) { const e = i * (sides + 1) + j, f = e - sides - 1; index.push(f - 1, f, e, f - 1, e, e - 1) }
    }
  })
  const g = new THREE.BufferGeometry(); g.setIndex(index)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  tint(k, c, g)
}
/** Four-sided face with chosen UVs, corners in order around it. Use on two-sided materials, or order anticlockwise seen from the front. */
export function quad(k: Kit, mat: THREE.Material, c: [P, P, P, P], uv: [number, number][]) {
  const v = c.map((p) => at(...p)), order = [0, 1, 2, 0, 2, 3]
  const nor = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize()
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => v[i].toArray()), 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(order.flatMap(() => nor.toArray()), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => uv[i]), 2))
  k.add(mat, g)
}

/** Flat palette-coloured face, seen from the side on which its corners run anticlockwise. */
export function tintQuad(k: Kit, c: Colour, corners: [P, P, P, P]) {
  const i = names.indexOf(c), u = ((i % 8) + 0.5) / 8, v = (Math.floor(i / 8) + 0.5) / 8
  quad(k, swatch, corners, [[u, v], [u, v], [u, v], [u, v]])
}

/** White fretwork hanging under the sheet skirts; one scallop is 0.4 m wide and 0.22 m deep. v = 0 is the top. */
const laceMap = paint(256, 128, [0.4, 0.22], (g, w, h) => {
  g.clearRect(0, 0, w, h)
  g.fillStyle = '#f4f3ee'
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, 52)
  g.bezierCurveTo(225, 44, 205, 92, 178, 80); g.bezierCurveTo(158, 76, 150, 104, 128, 127)
  g.bezierCurveTo(106, 104, 98, 76, 78, 80); g.bezierCurveTo(51, 92, 31, 44, 0, 52); g.closePath(); g.fill()
  g.globalCompositeOperation = 'destination-out'
  const hole = (x: number, y: number, rx: number, ry: number, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill() }
  hole(128, 58, 11, 19); hole(96, 50, 17, 9, 0.6); hole(160, 50, 17, 9, -0.6); hole(128, 93, 6, 11)
  hole(48, 32, 16, 9, -0.4); hole(208, 32, 16, 9, 0.4); hole(0, 30, 9, 14); hole(w, 30, 9, 14)
  g.globalCompositeOperation = 'source-over'
})
laceMap.flipY = false
export const lace = new THREE.MeshStandardMaterial({ map: laceMap, roughness: 0.7, alphaTest: 0.4, side: THREE.DoubleSide, emissive: '#2a2a28' })

/** Writing: the gate name, the side notes and the signboard, all in one picture. Areas are [left, top, width, height] in pixels. */
export const TEXT = { gate: [0, 0, 640, 340], note: [640, 0, 384, 200], pillar: [640, 220, 384, 60], sign: [0, 360, 1024, 420] } as const
const FONT = '"Noto Sans Bengali","Nirmala UI",sans-serif'
const textMap = paint(1024, 800, [1, 1], (g) => {
  g.clearRect(0, 0, 1024, 800)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const write = (s: string, x: number, y: number, size: number, max: number, shadow = 5) => {
    g.font = `bold ${size}px ${FONT}`
    g.fillStyle = '#2a1414'; g.fillText(s, x + shadow, y + shadow, max)
    g.fillStyle = '#f4f1ee'; g.fillText(s, x, y, max)
  }
  write('সম্পর্ক লজ', 320, 90, 140, 620, 7)
  write('অনুষ্ঠান বাড়ী', 320, 215, 76, 500)
  write('Mob.7003642977 / 9830779721', 320, 298, 46, 620, 3)
  write('(AC/NON AC) রুমসহ', 832, 42, 40, 370, 2); write('GUEST দের থাকার জন্য', 832, 100, 40, 370, 2); write('সুব্যবস্থা আছে।', 832, 158, 40, 370, 2)
  g.fillStyle = '#c4462c'; g.font = `bold 40px ${FONT}`; g.fillText('বিজ্ঞাপন মারিবেন না', 832, 250, 370)
  g.fillStyle = '#e8e6e0'; g.fillRect(0, 360, 1024, 420)
  g.fillStyle = '#c62a35'; g.fillRect(16, 376, 992, 388)
  write('সম্পর্ক লজ', 512, 525, 196, 930, 10)
  g.fillStyle = '#232126'; g.beginPath(); g.roundRect(90, 655, 844, 84, 42); g.fill()
  write('MOB: 7003642977 / 9830779721', 512, 699, 56, 790, 2)
})
textMap.flipY = false
textMap.repeat.set(1, 1)
export const lettering = new THREE.MeshStandardMaterial({ map: textMap, roughness: 0.6, alphaTest: 0.35, side: THREE.DoubleSide })

/** A piece of the writing picture on a face: corners top left, top right, bottom right, bottom left as the reader sees it. */
export function write(k: Kit, area: keyof typeof TEXT, c: [P, P, P, P]) {
  const [l, t, w, h] = TEXT[area], u0 = l / 1024, u1 = (l + w) / 1024, v0 = t / 800, v1 = (t + h) / 800
  quad(k, lettering, c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])
}

const stains = paint(512, 512, [4, 4], (g, w, h, r) => {
  g.fillStyle = '#8d897b'; g.fillRect(0, 0, w, h)
  speckle(g, w, h, r, 700, 22, 0.09); speckle(g, w, h, r, 4000, 3, 0.2)
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(30,32,26,${r() * 0.28})`; g.fillRect(r() * w, r() * h * 0.4, 4 + r() * 22, 40 + r() * 190) }
})
/** Blackened old cement. */
export const weathered = new THREE.MeshStandardMaterial({ map: stains, roughness: 0.95 })
