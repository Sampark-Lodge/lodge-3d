/** Helpers for the inside: one flat-colour palette material, walls with openings, one picture atlas. */
import * as THREE from 'three'
import type { Kit, Opening } from '../kit'
import { M } from '../materials'
import { paint, seeded } from '../textures'

const COLORS = {
  chair: '#99130f', hallRed: '#a8201f', cream: '#e6c58d', teal: '#2a9fb5', purple: '#7b3a75', magenta: '#a9479a', paleBlue: '#a9c4e4', rosePink: '#e2b3bd',
  white: '#f1eeec', black: '#1c1a1a', darkWood: '#3f1b12', wood: '#98501f', pinkShutter: '#d99678', creamShutter: '#c4a06c', louvre: '#9a6a48', yellow: '#f2d022', ceilBlue: '#3d8fd6',
  frameBlue: '#1d4e9e', tableBlue: '#5fa6d6', post: '#ecd08f', postRed: '#8e2a24', green: '#1fae2b', darkGreen: '#15701f', grey: '#8d8a85', lightGrey: '#c6c8c6',
  darkGrey: '#4b5158', greyBlue: '#7f8a9c', brown: '#5a1f16', coral: '#dd4b45', beamRed: '#a5302a', mint: '#48c896', palePink: '#f3a3b5', sofa: '#e6d9b4',
  carpet: '#a0826f', redTop: '#93463a', gold: '#c9a440', maroon: '#511a1d', tread: '#dcc681', railBlue: '#2e8fd0', yellowWall: '#f0cf4a', orange: '#e0892f',
  steel: '#b9bdc0', bedWood: '#6e3010', red: '#c4271f', counter: '#9a9692',
}
export type Color = keyof typeof COLORS
const darker = (m: THREE.MeshStandardMaterial, color: string) => { const c = m.clone(); c.color.set(color); return c }
export const MARBLE = darker(M.marble, '#e2ddd4'), LEAFTILE = darker(M.leafTile, '#d6dbd4')
export const CONCRETE = darker(M.concrete, '#dcd3cb'), TILES = darker(M.roundTiles, '#e6dcd3')
/** Green-and-white brick wallpaper with yellow-green joints. */
export const BRICK = new THREE.MeshStandardMaterial({ roughness: 0.6, color: '#eeeeee', map: paint(512, 512, [1.2, 1.04], (g, w, h, r) => {
  g.fillStyle = '#c4cc3a'; g.fillRect(0, 0, w, h)
  for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { g.fillStyle = r() > 0.5 ? '#c3d8bd' : '#d6e4cf'; g.fillRect((i + (j % 2) / 2) * w / 4 + 6, j * h / 8 + 6, w / 4 - 12, h / 8 - 12) }
}) })
export type Paint = Color | THREE.Material
const NAMES = Object.keys(COLORS) as Color[]

const paletteTex = paint(256, 256, [1, 1], (g) => { NAMES.forEach((k, i) => { g.fillStyle = COLORS[k]; g.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32) }) })
paletteTex.magFilter = paletteTex.minFilter = THREE.NearestFilter
paletteTex.generateMipmaps = false
paletteTex.anisotropy = 1
export const PAL = new THREE.MeshStandardMaterial({ color: '#f2f2f2', map: paletteTex, roughness: 0.48 })
// Rooms get no true shade from the sky light, so their paint is held slightly darker.
const PAL_IN = new THREE.MeshStandardMaterial({ color: '#dedede', map: paletteTex, roughness: 0.55 })
const INDOOR = new Set<Color>(['hallRed', 'cream', 'purple', 'magenta', 'paleBlue', 'rosePink', 'teal', 'ceilBlue', 'beamRed'])

/** Any world-space geometry in a palette colour or a material. */
export function G(kit: Kit, p: Paint, g: THREE.BufferGeometry) {
  if (typeof p !== 'string') return kit.add(p, g)
  const i = NAMES.indexOf(p), u = ((i % 8) + 0.5) / 8, v = 1 - (Math.floor(i / 8) + 0.5) / 8
  const uv = new Float32Array(g.attributes.position.count * 2)
  for (let k = 0; k < uv.length; k += 2) { uv[k] = u; uv[k + 1] = v }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  kit.add(INDOOR.has(p) ? PAL_IN : PAL, g)
}
/** Box in plan metres. */
export function B(kit: Kit, p: Paint, x0: number, x1: number, n0: number, n1: number, h0: number, h1: number, solid = false) {
  if (typeof p !== 'string') return kit.box(p, x0, x1, n0, n1, h0, h1, solid)
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(h1 - h0), Math.abs(n1 - n0))
  g.translate((x0 + x1) / 2, (h0 + h1) / 2, -(n0 + n1) / 2)
  G(kit, p, g)
  if (solid) kit.block(x0, x1, n0, n1)
}
/** Wall like Kit.wallX / wallN but with palette colours. along 'x': wall at n=c, `low` faces smaller n. along 'n': wall at x=c. */
export function W(kit: Kit, along: 'x' | 'n', low: Paint, high: Paint, a: number, b: number, c: number, h0: number, h1: number, holes: Opening[] = [], thick = 0.2) {
  const piece = (p: number, q: number, u: number, v: number) => {
    if (q - p < 0.005 || v - u < 0.005) return
    const half = low === high ? [[c - thick / 2, c + thick / 2, low] as const] : [[c - thick / 2, c, low] as const, [c, c + thick / 2, high] as const]
    for (const [s, e, m] of half) if (along === 'x') B(kit, m, p, q, s, e, u, v); else B(kit, m, s, e, p, q, u, v)
    if (u < h0 + 0.9 && u < 1 && v > h0 + 0.5) { if (along === 'x') kit.block(p, q, c - thick / 2, c + thick / 2); else kit.block(c - thick / 2, c + thick / 2, p, q) }
  }
  let from = a
  for (const o of [...holes].sort((p, q) => p.a - q.a)) { piece(from, o.a, h0, h1); piece(o.a, o.b, h0, o.h0); piece(o.a, o.b, o.h1, h1); from = o.b }
  piece(from, b, h0, h1)
}
/** Flat floor (facing up) or ceiling (facing down) with texture in world metres. */
export function flat(kit: Kit, p: Paint, x0: number, x1: number, n0: number, n1: number, h: number, down = false) {
  const g = new THREE.PlaneGeometry(x1 - x0, n1 - n0)
  g.rotateX(down ? Math.PI / 2 : -Math.PI / 2)
  g.translate((x0 + x1) / 2, h, -(n0 + n1) / 2)
  const pos = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), -pos.getZ(i))
  G(kit, p, g)
}
/** Upright shape drawn in (along, height), extruded. plane 'n': along = n, on x = at .. at+depth. plane 'x': along = x, on n = at-depth .. at. */
export function upright(kit: Kit, p: Paint, shape: THREE.Shape, plane: 'x' | 'n', at: number, depth: number, curve = 10) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: curve })
  if (plane === 'n') { g.rotateY(Math.PI / 2); g.translate(at, 0, 0) } else g.translate(0, 0, -at)
  G(kit, p, g)
}
/** Plan shape in (x, n), standing from h upwards by depth. Cap and sides may differ. */
export function slab(kit: Kit, cap: Paint, side: Paint, shape: THREE.Shape, h: number, depth: number, curve = 12) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: curve })
  g.rotateX(-Math.PI / 2); g.translate(0, h, 0)
  for (const gr of g.groups) {
    const part = new THREE.BufferGeometry()
    for (const k of ['position', 'normal', 'uv']) {
      const a = g.attributes[k] as THREE.BufferAttribute
      part.setAttribute(k, new THREE.BufferAttribute((a.array as Float32Array).slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize))
    }
    G(kit, gr.materialIndex === 0 ? cap : side, part)
  }
}

/* ---------- picture atlas: door leaf, leaf glass, amber panel, bed cover, wrapped door ---------- */
type Region = [number, number, number, number] // x, y, w, h in canvas pixels
export const REGION = {
  door: [0, 0, 384, 1024] as Region,
  frost: [384, 0, 384, 512] as Region,
  amber: [768, 0, 256, 512] as Region,
  cover: [384, 512, 384, 384] as Region,
  wrap: [768, 512, 256, 512] as Region,
}
const atlasTex = paint(1024, 1024, [1, 1], (g) => {
  const r = seeded(7)
  const inside = ([x, y, w, h]: Region, fn: (w: number, h: number) => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore() }
  inside(REGION.door, (w, h) => {
    const grain = () => { for (let i = 0; i < 260; i++) { g.strokeStyle = r() > 0.5 ? `rgba(60,20,2,${r() * 0.4})` : `rgba(240,160,70,${r() * 0.3})`; g.lineWidth = r() * 3; const x = r() * w, d = r() * 30 - 15; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + d, h * 0.3, x - d, h * 0.6, x + d / 2, h); g.stroke() } }
    g.fillStyle = '#a4581f'; g.fillRect(0, 0, w, h); grain()
    const glass = (x: number, y: number, gw: number, gh: number) => { const c = g.createLinearGradient(x, y, x + gw, y + gh); c.addColorStop(0, '#6d8288'); c.addColorStop(0.5, '#1f2b2e'); c.addColorStop(1, '#3c4a46'); g.fillStyle = c; g.fillRect(x, y, gw, gh); g.lineWidth = 9; g.strokeStyle = '#5e2a0c'; g.strokeRect(x, y, gw, gh) }
    glass(40, 70, w - 80, 560)
    // the crossing circle: half on each leaf, meeting at the right edge
    g.lineWidth = 46; g.strokeStyle = '#a95c22'
    for (const [cx, cy, rad] of [[w + 20, 400, 255], [-95, 400, 205]] as const) { g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.stroke() }
    g.lineWidth = 5; g.strokeStyle = '#4a2008'
    for (const [cx, cy, rad] of [[w + 20, 400, 232], [w + 20, 400, 278], [-95, 400, 182], [-95, 400, 228]] as const) { g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.stroke() }
    g.fillStyle = '#9a4f1c'; g.fillRect(40, 392, w - 80, 16)
    // lower wooden panel with curved top
    g.fillStyle = '#8c4417'; g.beginPath(); g.moveTo(40, 970); g.lineTo(40, 760); g.quadraticCurveTo(w * 0.55, 740, w - 40, 660); g.lineTo(w - 40, 970); g.closePath(); g.fill(); g.lineWidth = 12; g.strokeStyle = '#c0742f'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#4a2008'; g.stroke()
    g.lineWidth = 14; g.strokeStyle = '#6a300f'; g.strokeRect(7, 7, w - 14, h - 14)
  })
  inside(REGION.frost, (w, h) => {
    const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#dfeaec'); c.addColorStop(0.55, '#e8dcdc'); c.addColorStop(1, '#c4d0d8'); g.fillStyle = c; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); const l = 14 + r() * 22; g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.45})`; g.strokeStyle = 'rgba(110,130,140,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.5, l, 0); g.quadraticCurveTo(0, l * 0.5, -l, 0); g.fill(); g.stroke(); g.restore() }
  })
  inside(REGION.amber, (w, h) => {
    const c = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.6); c.addColorStop(0, '#ffd35a'); c.addColorStop(0.6, '#e8960c'); c.addColorStop(1, '#8a4a02'); g.fillStyle = c; g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(255,240,180,.85)'; g.lineWidth = 4
    const line = (s: string) => g.stroke(new Path2D(s))
    line('M30 490 L30 110 Q30 70 70 70 Q80 25 128 22 Q176 25 186 70 Q226 70 226 110 L226 490')
    line('M55 150 Q128 40 201 150'); line('M70 165 Q128 75 186 165')
    for (let i = 0; i < 11; i++) { const a = Math.PI * (1.08 + i * 0.084); g.beginPath(); g.arc(128 + Math.cos(a) * 82, 160 + Math.sin(a) * 82, 9, 0, 7); g.stroke() }
    for (const [x, y, rx, ry] of [[128, 165, 30, 36], [128, 265, 44, 66], [128, 365, 62, 34], [82, 280, 16, 50], [174, 280, 16, 50], [128, 440, 70, 24]] as const) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke() }
  })
  inside(REGION.cover, (w, h) => {
    g.fillStyle = '#c92f2a'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 48 + (j % 2) * 24 + 10, y = j * 48 + 24; g.fillStyle = ['#f3c23a', '#f6e6d0', '#ef7b8a'][(i + j) % 3]; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k) * 9, y + Math.sin(k) * 9, 8, 5, k, 0, 7); g.fill() } g.fillStyle = '#7a1c24'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill() }
  })
  inside(REGION.wrap, (w, h) => {
    g.fillStyle = '#b4b0ae'; g.fillRect(0, 0, w, h)
    for (let j = 0; j < 18; j++) for (let i = 0; i < 5; i++) { g.fillStyle = r() > 0.6 ? '#3f6a9c' : '#8a7f7c'; g.fillRect(i * 56 + (j % 2) * 28 + r() * 6, j * 29 + 8, 22, 6); g.fillRect(i * 56 + (j % 2) * 28 + 6, j * 29 + 17, 10, 3) }
    g.strokeStyle = '#e6e8ea'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#e6e8ea'; g.fillRect(14, h * 0.47, w - 28, 16)
    g.fillStyle = '#f2f2ee'; g.fillRect(110, h * 0.43, 40, 30)
  })
})
export const ATLAS = new THREE.MeshStandardMaterial({ map: atlasTex, roughness: 0.35 })
/** Same pictures, lit from behind (frosted glass, amber panel). */
export const GLOW = new THREE.MeshStandardMaterial({ color: '#333', map: atlasTex, emissive: '#fff', emissiveMap: atlasTex, emissiveIntensity: 0.62, roughness: 0.3 })

type P3 = [number, number, number]
/** Picture on a flat four-cornered face. Corners [x, n, h]: picture's bottom-left, bottom-right, top-right, top-left as seen by the viewer. */
export function picture(kit: Kit, mat: THREE.Material, region: Region, c: [P3, P3, P3, P3]) {
  const [x, y, w, h] = region, u0 = (x + 2) / 1024, u1 = (x + w - 2) / 1024, v0 = 1 - (y + h - 2) / 1024, v1 = 1 - (y + 2) / 1024
  const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], order = [0, 1, 2, 0, 2, 3]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => [c[i][0], c[i][2], -c[i][1]]), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => uv[i]), 2))
  g.computeVertexNormals()
  kit.add(mat, g)
}
/** Picture on an upright face facing: '+x','-x' (spanning n a..b at x = at) or '+n','-n' (spanning x a..b at n = at). */
export function face(kit: Kit, mat: THREE.Material, region: Region, facing: '+x' | '-x' | '+n' | '-n', at: number, a: number, b: number, h0: number, h1: number) {
  const [l, r] = facing === '-x' || facing === '+n' ? [b, a] : [a, b] // left and right as seen by the viewer
  const p = (s: number, h: number): P3 => (facing[1] === 'x' ? [at, s, h] : [s, at, h])
  picture(kit, mat, region, [p(l, h0), p(r, h0), p(r, h1), p(l, h1)])
}
