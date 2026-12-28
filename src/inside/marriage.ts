/** Marriage area with the painted alpana, and the tiled walk in front of the reception. */
import * as THREE from 'three'
import type { Site } from '../kit'
import { MARRIAGE } from '../layout'
import { M } from '../materials'
import { seeded } from '../textures'
import { B, G, flat } from './common'
import type { Fans, Furniture } from './furniture'
import { wedding } from './wedding'

/** The big round folk painting: rings of petals, leaves, waves and a flower, on clear ground. */
function alpanaTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const g = c.getContext('2d')!, r = seeded(11)
  const W = '#fffaf0', Y = '#d99400', R = '#a81c16', E = '#2f6a2a'
  g.translate(512, 512); g.lineCap = 'round'
  const ring = (rad: number, w: number, color: string) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.stroke() }
  const around = (n: number, rad: number, fn: (i: number) => void, phase = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i + phase) / n * Math.PI * 2); g.translate(rad, 0); fn(i); g.restore() } }
  const leaf = (len: number, wide: number, color: string, angle = 0) => { g.save(); g.rotate(angle); g.fillStyle = color; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -wide, len, 0); g.quadraticCurveTo(len * 0.45, wide, 0, 0); g.fill(); g.restore() }
  const dot = (x: number, y: number, rad: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill() }
  // thin wash of lime under the whole thing
  const wash = g.createRadialGradient(0, 0, 0, 0, 0, 500); wash.addColorStop(0, 'rgba(120,84,70,.42)'); wash.addColorStop(0.92, 'rgba(120,84,70,.36)'); wash.addColorStop(1, 'rgba(120,84,70,0)')
  dot(0, 0, 500, wash as unknown as string)
  // outer fringe of drops
  around(72, 462, (i) => { leaf(40, 13, W); dot(46, 0, 4, [Y, R, E][i % 3]); leaf(18, 6, [Y, W, R][i % 3]) })
  around(72, 462, () => dot(8, 0, 5, W), 0.5)
  ring(458, 9, W); ring(444, 5, R); ring(433, 3, W)
  // leafy scroll
  g.strokeStyle = W; g.lineWidth = 6; g.beginPath()
  for (let i = 0; i <= 360; i++) { const a = i / 360 * Math.PI * 2, q = 395 + Math.sin(a * 24) * 18; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
  g.stroke()
  around(48, 395, (i) => { const d = i % 2 ? 1 : -1; for (const k of [-0.9, 0, 0.9]) leaf(30 - Math.abs(k) * 6, 8, i % 4 === 1 && k === 0 ? E : W, (d > 0 ? Math.PI : 0) + k) })
  around(48, 425, (i) => dot(0, 0, 6, i % 2 ? Y : R), 0.5)
  ring(355, 12, Y); ring(340, 5, W); ring(330, 3, R)
  // waves
  around(56, 303, () => { g.strokeStyle = W; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 19, -Math.PI / 2, Math.PI / 2); g.stroke(); g.beginPath(); g.arc(0, 0, 9, -Math.PI / 2, Math.PI / 2); g.stroke(); dot(24, 0, 3.5, Y) })
  ring(290, 6, W); ring(277, 8, Y); ring(264, 4, W)
  // large petals with leaf sprigs inside
  around(16, 150, (i) => {
    g.strokeStyle = W; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(50, -62, 106, 0); g.quadraticCurveTo(50, 62, 0, 0); g.stroke()
    g.lineWidth = 3; g.beginPath(); g.moveTo(8, 0); g.lineTo(86, 0); g.stroke()
    for (const x of [22, 40, 58]) for (const d of [-1, 1]) { g.save(); g.translate(x, 0); leaf(22, 6, x === 40 ? (i % 2 ? R : E) : W, d * 0.8); g.restore(); dot(x + 12, d * (15 + r() * 3), 4, W) }
    dot(94, 0, 6, i % 2 ? Y : R)
  })
  around(16, 232, () => { leaf(26, 11, R, 0.25); leaf(26, 11, W, -0.55); dot(-4, 0, 7, Y) }, 0.5)
  ring(146, 8, W); ring(133, 7, Y); ring(120, 3, W)
  around(32, 100, (i) => { dot(0, 0, 9, i % 2 ? W : R) })
  ring(84, 5, W)
  // centre flower
  around(8, 10, () => leaf(68, 24, R))
  around(8, 16, () => leaf(46, 11, W))
  around(8, 26, () => leaf(46, 10, W), 0.5)
  dot(0, 0, 22, Y); dot(0, 0, 11, R); dot(0, 0, 5, W)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

export function marriage(s: Site, f: Furniture, fans: Fans) {
  const k = s.base, roof = s.roof
  const alpana = new THREE.MeshStandardMaterial({ color: '#d0d0d0', map: alpanaTexture(), transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })
  const g = new THREE.PlaneGeometry(4.2, 4.2); g.rotateX(-Math.PI / 2); g.translate(5, 0.022, -19)
  k.add(alpana, g)

  // raised platform along the lodging wall
  B(k, M.greyPlinth, 7.9, 9.4, 17.2, 20.5, 0, 0.72, true)
  B(k, 'redTop', 7.88, 9.42, 17.18, 20.52, 0.72, 0.76)
  B(k, 'redTop', 8.3, 8.9, 19.3, 19.8, 0.76, 0.84)
  const disc = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 20); disc.translate(8.45, 0.785, -18.0); G(k, 'redTop', disc)
  for (const r of [0.28, 0.16]) { const t = new THREE.TorusGeometry(r, 0.018, 4, 20); t.rotateX(Math.PI / 2); t.translate(8.45, 0.812, -18.0); G(k, 'brown', t) }
  B(k, M.cement, 8.2, 9.1, 20.65, 21.15, 0, 0.62, true)

  // the photos show tables and chairs stacked here; the owner wants the hall dressed for a wedding instead
  wedding(s, f)

  // yellow posts at the corners and the garden edge
  for (const [x, n] of [[0.45, 14.95], [0.45, 23.3], [4.8, 23.3], [9.25, 23.3]] as const) {
    k.rod(M.post, [x, n, 0], [x, n, MARRIAGE.roofLow], 0.06, 8)
    k.block(x - 0.07, x + 0.07, n - 0.07, n + 0.07)
  }
  // fans and tube lights under the sheet roof
  for (const x of [2.5, 6.5]) for (const n of [17, 21]) fans.add(s, x, n, 3.3, 3.85)
  for (const [x, n] of [[4.5, 16.2], [4.5, 19.2], [4.5, 22.2], [1.4, 19.2], [7.8, 19.2]] as const) {
    B(roof, M.lamp, x - 0.6, x + 0.6, n - 0.025, n + 0.025, 3.34, 3.39)
    for (const d of [-0.55, 0.55]) roof.rod(M.steel, [x + d, n, 3.39], [x + d, n, 3.85], 0.008, 4)
  }

  walk(s)
}

/** White vaulted ceiling over the tiled walk, with a small chandelier. */
function walk(s: Site) {
  const roof = s.roof
  const h = (n: number) => 3.45 + 0.75 * Math.sin(Math.PI * THREE.MathUtils.clamp((n - 7.4) / 7.5, 0, 1))
  const strip = (x0: number, x1: number, n0: number, n1: number, parts: number) => {
    for (let i = 0; i < parts; i++) {
      const a = n0 + (n1 - n0) * i / parts, b = n0 + (n1 - n0) * (i + 1) / parts
      roof.panel(M.ceilingWhite, [[x0, a, h(a)], [x0, b, h(b)], [x1, b, h(b)], [x1, a, h(a)]])
    }
  }
  strip(0.25, 1.88, 7.4, 14.9, 16)
  strip(1.88, 3.38, 7.4, 10.28, 6)
  flat(roof, M.ceilingWhite, 0.25, 1.88, 7.3, 7.4, h(7.4), true)
  // moulded circle and chandelier
  const cx = 1.05, cn = 11.2, top = h(cn) - 0.02
  const t = new THREE.TorusGeometry(0.6, 0.015, 4, 32); t.rotateX(Math.PI / 2); t.translate(cx, top - 0.02, -cn); G(roof, 'lightGrey', t)
  roof.rod(M.gateDark, [cx, cn, top], [cx, cn, 3.45], 0.008, 4)
  const hub = new THREE.SphereGeometry(0.07, 8, 6); hub.scale(1, 1.6, 1); hub.translate(cx, 3.4, -cn); G(roof, 'gold', hub)
  const hoop = new THREE.TorusGeometry(0.22, 0.012, 4, 20); hoop.rotateX(Math.PI / 2); hoop.translate(cx, 3.33, -cn); G(roof, 'gold', hoop)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = cx + Math.cos(a) * 0.22, n = cn + Math.sin(a) * 0.22
    roof.rod(M.tread, [cx, cn, 3.36], [x, n, 3.33], 0.008, 4)
    const bulb = new THREE.SphereGeometry(0.028, 6, 5); bulb.translate(x, 3.39, -n); G(roof, M.lamp, bulb)
    const drop = new THREE.OctahedronGeometry(0.035); drop.scale(0.7, 1.4, 0.7); drop.translate(x, 3.27, -n); G(roof, 'white', drop)
  }
}
