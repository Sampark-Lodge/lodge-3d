/** Shared materials. Boxes carry UVs in metres, so every picture keeps its true size. */
import * as THREE from 'three'
import { clouds, paint, relief, speckle } from './textures'

const plasterRelief = relief(256, 256, [1.2, 1.2], 1.6, (g, w, h, r) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 1600, 5, 0.22) })
const wear = paint(512, 512, [4, 4], (g, w, h, r) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); clouds(g, w, h, r, 90, 90, 0.07); speckle(g, w, h, r, 900, 4, 0.06) })
/** Painted plaster in any colour. */
export const plaster = (color: string, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, map: wear, normalMap: plasterRelief, normalScale: new THREE.Vector2(0.35, 0.35), roughness })
export const plain = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })

/** Ribbed roofing sheet: ribs run along the second UV direction, 0.25 m apart. */
const ribs = relief(256, 16, [1, 1], 5, (g, w, h) => {
  for (let x = 0; x < w; x++) { const p = (x / w * 4) % 1; const v = p < 0.1 ? p / 0.1 : p < 0.2 ? 1 : p < 0.3 ? 1 - (p - 0.2) / 0.1 : 0; const c = Math.round(60 + v * 150); g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(x, 0, 1, h) }
})
const ribShade = paint(256, 16, [1, 1], (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i * 64 + 19, 0, 5, h); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(i * 64, 0, 6, h) }
})
const sheet = (color: string, roughness: number) => new THREE.MeshStandardMaterial({ color, map: ribShade, normalMap: ribs, normalScale: new THREE.Vector2(0.8, 0.8), roughness, metalness: 0.15, side: THREE.DoubleSide })

const concrete = paint(1024, 1024, [5, 5], (g, w, h, r) => { g.fillStyle = '#a19a94'; g.fillRect(0, 0, w, h); clouds(g, w, h, r, 160, 130, 0.14); speckle(g, w, h, r, 5000, 3, 0.16); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(225,220,214,${r() * 0.35})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 16, 2 + r() * 6, r() * 3, 0, 7); g.fill() } })

/** Pinkish round-pattern parking tiles of the walk beside the reception. */
const roundTiles = paint(1024, 1024, [1.2, 1.2], (g, w, h, r) => {
  g.fillStyle = '#cfc4b8'; g.fillRect(0, 0, w, h)
  const c = (cx: number, cy: number) => {
    for (let ring = 5; ring >= 0; ring--) {
      const r0 = ring * 82, r1 = r0 + 76, m = ring === 0 ? 1 : 6 + ring * 4
      for (let k = 0; k < m; k++) {
        const a = k / m * 6.2832, b = (k + 0.88) / m * 6.2832
        const t = r() * 16 - 8
        g.fillStyle = ring % 2 === (k % 5 === 0 ? 1 : 0) ? `rgb(${168 + t},${128 + t},${112 + t})` : `rgb(${190 + t},${178 + t},${164 + t})`
        g.beginPath(); g.arc(cx, cy, r1, a, b); g.arc(cx, cy, r0 + 4, b, a, true); g.closePath(); g.fill()
      }
    }
  }
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) c(x, y)
  g.save(); g.beginPath(); g.arc(w / 2, h / 2, 330, 0, 7); g.clip(); c(w / 2, h / 2); g.restore()
})
const marble = paint(1024, 1024, [2.4, 2.4], (g, w, h, r) => {
  g.fillStyle = '#e4dfd6'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const t = r() * 14; g.save(); g.beginPath(); g.rect(i * 256, j * 256, 256, 256); g.clip(); g.fillStyle = `rgb(${222 + t},${216 + t},${206 + t})`; g.fillRect(i * 256, j * 256, 256, 256)
    for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(120,112,104,${0.08 + r() * 0.22})`; g.lineWidth = 1 + r() * 7; let x = i * 256 + r() * 256, y = j * 256; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 7; s++) { x += r() * 90 - 40; y += 45; g.lineTo(x, y) } g.stroke() }
    g.restore(); g.strokeStyle = 'rgba(110,100,92,.35)'; g.lineWidth = 1.5; g.strokeRect(i * 256, j * 256, 256, 256) }
})
const wood = paint(512, 1024, [0.6, 1.8], (g, w, h, r) => { g.fillStyle = '#9a4f1c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.strokeStyle = r() > 0.5 ? `rgba(70,26,4,${r() * 0.35})` : `rgba(230,140,60,${r() * 0.25})`; g.lineWidth = r() * 3; const x = r() * w, d = r() * 26 - 13; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + d, h * 0.3, x - d, h * 0.6, x + d / 2, h); g.stroke() } })
const slats = relief(256, 8, [0.4, 0.4], 6, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = '#111'; g.fillRect(i * 32, 0, 32, h); g.fillStyle = '#ddd'; g.fillRect(i * 32 + 6, 0, 20, h) } })
const slatColor = paint(256, 8, [0.4, 0.4], (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = '#2a0f06'; g.fillRect(i * 32, 0, 32, h); g.fillStyle = '#7a3a1c'; g.fillRect(i * 32 + 6, 0, 20, h); g.fillStyle = '#94502a'; g.fillRect(i * 32 + 8, 0, 5, h) } })
const brickWall = (ground: string, joint: string, w0: number, h0: number) => paint(512, 512, [w0 * 4, h0 * 8], (g, w, h, r) => { g.fillStyle = joint; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { g.fillStyle = ground; g.globalAlpha = 0.8 + r() * 0.2; g.fillRect((i + (j % 2) / 2) * w / 4 + 4, j * h / 8 + 4, w / 4 - 8, h / 8 - 8) } g.globalAlpha = 1 })
const leafTile = paint(512, 512, [0.6, 0.6], (g, w, h, r) => { g.fillStyle = '#e9efe6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.fillStyle = ['#64806f', '#8aa08f', '#4b5f63', '#a0714d'][Math.floor(r() * 3.3)]; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(k * 7, k % 2 ? 9 : -9, 10, 4, k % 2 ? 0.7 : -0.7, 0, 7); g.fill() } g.restore() } })
const granite = paint(256, 256, [0.5, 0.5], (g, w, h, r) => { g.fillStyle = '#9a9692'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 5000, 3, 0.7) })
const oldBrick = paint(1024, 1024, [3, 3], (g, w, h, r) => { g.fillStyle = '#6d5a4a'; g.fillRect(0, 0, w, h); for (let j = 0; j < 40; j++) for (let i = -1; i < 13; i++) { const t = r() * 50; g.fillStyle = r() > 0.12 ? `rgb(${150 + t},${70 + t * 0.5},${40 + t * 0.3})` : '#4e4338'; g.fillRect((i + (j % 2) / 2) * 85 + 3, j * 25.6 + 3, 78, 20) } clouds(g, w, h, r, 160, 90, 0.25) })
const grass = paint(1024, 1024, [6, 6], (g, w, h, r) => { g.fillStyle = '#8f8a58'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,130,90,${r() * 0.25})`; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 90, 30 + r() * 60, r() * 3, 0, 7); g.fill() } for (let i = 0; i < 26000; i++) { const x = r() * w, y = r() * h; g.strokeStyle = `hsla(${62 + r() * 40},${28 + r() * 26}%,${32 + r() * 28}%,.7)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - r() * 11); g.stroke() } })
const asphalt = paint(1024, 1024, [7, 7], (g, w, h, r) => { g.fillStyle = '#85817b'; g.fillRect(0, 0, w, h); clouds(g, w, h, r, 120, 150, 0.14); speckle(g, w, h, r, 9000, 2.4, 0.25) })
const mapped = (map: THREE.Texture, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness, ...extra })

export const M = {
  // outside walls
  yellow: plaster('#f2dc12'), pink: plaster('#f0707a'), coral: plaster('#e25a55'), rosePlinth: plaster('#dd8278'), greyPlinth: plaster('#7f8a9c'),
  mint: plaster('#48c896'), palePink: plaster('#f3a3b5'), lime: plaster('#97cf52'), paleMint: plaster('#cfdcc9'), cream: plaster('#f0cf93'),
  yellowTrim: plaster('#f2d022'), cement: plaster('#a8a49e'), oldBrick: mapped(oldBrick, 0.95), blueTrim: plaster('#2f74b8'),
  // inside walls
  hallCream: plaster('#e6c58d', 0.55), hallRed: plaster('#a8201f', 0.5), teal: plaster('#2a9fb5', 0.5), purple: plaster('#7b3a75', 0.6), paleBlue: plaster('#a9c4e4', 0.6), rosePink: plaster('#dfaeb8', 0.6),
  ceilingWhite: plaster('#f1eeec', 0.5), brickGreen: mapped(brickWall('#cfe0c4', '#c2cf3a', 0.3, 0.13), 0.6), slat: mapped(slatColor, 0.45, { normalMap: slats }),
  leafTile: mapped(leafTile, 0.2), granite: mapped(granite, 0.25), darkTile: plain('#4b5158', 0.35),
  // roofs
  blueSheet: sheet('#1f4fb4', 0.38), greySheet: sheet('#b9beba', 0.55), oldBlueSheet: sheet('#6f86a8', 0.6),
  // floors and ground
  concrete: mapped(concrete, 0.7), roundTiles: mapped(roundTiles, 0.45), marble: mapped(marble, 0.16), blackStone: plain('#1c1a1a', 0.25), grass: mapped(grass, 1), asphalt: mapped(asphalt, 0.95), earth: plaster('#94836c', 1), slab: plaster('#8d8a85', 0.9),
  // metal, wood, plastic, glass
  gateRed: plain('#96231d', 0.5, 0.2), gateDark: plain('#5e1a18', 0.55, 0.2), barRust: plain('#83382a', 0.6, 0.3), steel: plain('#b7babd', 0.35, 0.7), post: plain('#ecd08f', 0.5), postRed: plain('#a32a24', 0.5), railBlue: plain('#2e8fd0', 0.45, 0.1), tread: plain('#d9c27c', 0.6),
  wood: mapped(wood, 0.3), darkWood: plain('#3a1a10', 0.35), shutterPink: plain('#eab79f', 0.6), shutterCream: plain('#d8c096', 0.6),
  plasticRed: plain('#ab1f1c', 0.35), plasticGreen: plain('#1fae2b', 0.45), tableBlue: plain('#5fa6d6', 0.5), frameBlue: plain('#1d4e9e', 0.5), fan: plain('#4b1719', 0.35, 0.2), white: plain('#f2f2ee', 0.35), black: plain('#1a1a1c', 0.5),
  frosted: new THREE.MeshPhysicalMaterial({ color: '#dfe9ea', roughness: 0.6, transparent: true, opacity: 0.86 }), glass: new THREE.MeshStandardMaterial({ color: '#33454a', roughness: 0.08, transparent: true, opacity: 0.55 }), mirror: new THREE.MeshStandardMaterial({ color: '#cfd6d8', roughness: 0.04, metalness: 1 }),
  lamp: new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4dd', emissiveIntensity: 1.6 }),
}
