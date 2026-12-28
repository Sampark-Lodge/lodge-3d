/** Small wall things: shutters, frosted windows, wall fans, air conditioners, switch plates, shelves. */
import * as THREE from 'three'
import type { Kit } from '../kit'
import { M } from '../materials'
import { ATLAS, B, G, GLOW, REGION, face, type Color } from './common'

export type Facing = '+x' | '-x' | '+n' | '-n'
/** Box standing on a wall face: across a..b along the wall, from d0 to d1 out of it. */
export function on(kit: Kit, p: Parameters<typeof B>[1], f: Facing, at: number, a: number, b: number, h0: number, h1: number, d0: number, d1: number) {
  const s = f[0] === '+' ? 1 : -1
  const u = Math.min(at + s * d0, at + s * d1), v = Math.max(at + s * d0, at + s * d1)
  if (f[1] === 'x') B(kit, p, u, v, a, b, h0, h1); else B(kit, p, a, b, u, v, h0, h1)
}
/** Flat oval on a wall face. */
export function oval(kit: Kit, p: Color, f: Facing, at: number, along: number, h: number, w: number, tall: number, out: number) {
  const g = new THREE.CircleGeometry(0.5, 14)
  g.scale(w, tall, 1)
  g.rotateY({ '+x': Math.PI / 2, '-x': -Math.PI / 2, '-n': 0, '+n': Math.PI }[f])
  const s = f[0] === '+' ? 1 : -1
  g.translate(f[1] === 'x' ? at + s * out : along, h, -(f[1] === 'x' ? along : at + s * out))
  G(kit, p, g)
}
/** Closed wooden shutters. `ovals` gives each leaf a small oval light, else the leaves are louvred. */
export function shutter(kit: Kit, f: Facing, at: number, a: number, b: number, h0: number, h1: number, color: Color, leaves: number, ovals = true, grille = false) {
  on(kit, color, f, at, a - 0.05, b + 0.05, h0 - 0.05, h1 + 0.05, 0, 0.02)
  const w = (b - a) / leaves, tall = h1 - h0
  // dark joints between the leaves and a frame edge, so that the shutters read from across a room
  for (let i = 0; i <= leaves; i++) on(kit, 'louvre', f, at, a + w * i - 0.012, a + w * i + 0.012, h0, h1, 0.02, 0.046)
  for (const [p, q] of [[h0 - 0.05, h0 - 0.015], [h1 + 0.015, h1 + 0.05]]) on(kit, 'louvre', f, at, a - 0.05, b + 0.05, p, q, 0.02, 0.05)
  for (let i = 0; i < leaves; i++) {
    const c = a + w * (i + 0.5)
    on(kit, color, f, at, c - w / 2 + 0.012, c + w / 2 - 0.012, h0 + 0.012, h1 - 0.012, 0.02, 0.04)
    if (ovals) {
      oval(kit, 'darkGrey', f, at, c, h0 + tall * 0.73, Math.min(0.15, w * 0.55), tall * 0.3, 0.044)
      for (const k of [0.16, 0.38]) on(kit, color, f, at, c - w * 0.3, c + w * 0.3, h0 + tall * k, h0 + tall * (k + 0.16), 0.04, 0.052)
    } else for (let k = 0.1; k < 0.95; k += 0.095) on(kit, 'louvre', f, at, c - w * 0.36, c + w * 0.36, h0 + tall * k, h0 + tall * k + 0.035, 0.04, 0.056)
  }
  if (grille) {
    for (let x = a + 0.08; x < b; x += 0.17) on(kit, 'wood', f, at, x, x + 0.018, h0, h1, 0.07, 0.085)
    for (let h = h0 + 0.05; h < h1; h += 0.36) on(kit, 'wood', f, at, a, b, h, h + 0.018, 0.07, 0.085)
  }
}
/** Sliding window with leaf-pattern glass, in an opening of a wall along x whose middle is at n. */
export function frosted(kit: Kit, n: number, x0: number, x1: number, h0: number, h1: number) {
  const m = (x0 + x1) / 2
  face(kit, GLOW, REGION.frost, '+n', n + 0.006, x0, x1, h0, h1)
  face(kit, GLOW, REGION.frost, '-n', n - 0.006, x0, x1, h0, h1)
  for (const [a, b] of [[x0, x0 + 0.05], [m - 0.03, m + 0.03], [x1 - 0.05, x1]]) B(kit, 'darkGrey', a, b, n - 0.04, n + 0.04, h0, h1)
  for (const h of [h0, h1 - 0.05]) B(kit, 'darkGrey', x0, x1, n - 0.045, n + 0.045, h, h + 0.05)
}
export function wallFan(kit: Kit, f: Facing, at: number, along: number, h: number) {
  const s = f[0] === '+' ? 1 : -1
  const p = (out: number): [number, number] => (f[1] === 'x' ? [at + s * out, along] : [along, at + s * out])
  on(kit, 'white', f, at, along - 0.05, along + 0.05, h - 0.3, h - 0.05, 0, 0.06)
  kit.rod(ATLAS, [...p(0.05), h - 0.12], [...p(0.2), h], 0.025, 5)
  const [x, n] = p(0.24)
  for (const g of [new THREE.TorusGeometry(0.21, 0.01, 4, 16), new THREE.TorusGeometry(0.11, 0.006, 4, 12), new THREE.BoxGeometry(0.42, 0.012, 0.008), new THREE.BoxGeometry(0.012, 0.42, 0.008), new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8).rotateX(Math.PI / 2)]) {
    if (f[1] === 'x') g.rotateY(Math.PI / 2)
    g.translate(x, h, -n)
    G(kit, 'white', g)
  }
}
export function aircon(kit: Kit, f: Facing, at: number, along: number, h: number) {
  on(kit, 'white', f, at, along - 0.46, along + 0.46, h, h + 0.3, 0, 0.21)
  on(kit, 'darkGrey', f, at, along - 0.4, along + 0.4, h + 0.04, h + 0.07, 0.21, 0.215)
  on(kit, 'white', f, at, along + 0.5, along + 0.53, h - 0.3, h + 0.1, 0, 0.03)
}
export function plate(kit: Kit, f: Facing, at: number, along: number, h = 1.45) {
  on(kit, 'white', f, at, along - 0.11, along + 0.11, h, h + 0.14, 0, 0.012)
  on(kit, 'darkGrey', f, at, along - 0.07, along + 0.07, h + 0.04, h + 0.1, 0.012, 0.016)
}
/** Open shelf niche: jambs, pale back and boards with yellow edges. */
export function niche(kit: Kit, f: Facing, at: number, a: number, b: number, h0: number, h1: number) {
  on(kit, 'paleBlue', f, at, a, b, h0, h1, 0, 0.012)
  for (const [p, q] of [[a - 0.04, a], [b, b + 0.04]]) on(kit, 'paleBlue', f, at, p, q, h0 - 0.04, h1 + 0.04, 0, 0.14)
  for (const h of [h0 - 0.04, h1]) on(kit, 'paleBlue', f, at, a, b, h, h + 0.04, 0, 0.14)
  for (let i = 1; i < 4; i++) {
    const h = h0 + ((h1 - h0) * i) / 4
    on(kit, 'paleBlue', f, at, a, b, h, h + 0.03, 0.012, 0.13)
    on(kit, 'gold', f, at, a, b, h - 0.004, h + 0.034, 0.13, 0.137)
  }
}
export const downlight = (kit: Kit, x: number, n: number, h: number, r = 0.07) => {
  const g = new THREE.CircleGeometry(r, 10); g.rotateX(Math.PI / 2); g.translate(x, h, -n); G(kit, M.lamp, g)
}
