import * as THREE from 'three'
export function seeded(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number, rand: () => number) => void
/** A repeating picture that covers `size` metres [across, up]. */
export function paint(w: number, h: number, size: [number, number], draw: Draw, color = true): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  draw(g, w, h, seeded(w * 31 + h * 7 + Math.round(size[0] * 100)))
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1 / size[0], 1 / size[1])
  t.anisotropy = 8
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}
export function speckle(g: CanvasRenderingContext2D, w: number, h: number, rand: () => number, count: number, size: number, alpha: number) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha * rand()})` : `rgba(0,0,0,${alpha * rand()})`
    const s = size * (0.3 + rand())
    g.beginPath(); g.ellipse(rand() * w, rand() * h, s, s * (0.4 + rand() * 0.6), rand() * 3, 0, 7); g.fill()
  }
}
/** Relief from a grey picture: light is high. */
export function relief(w: number, h: number, size: [number, number], strength: number, draw: Draw): THREE.CanvasTexture {
  return paint(w, h, size, (g, W, H, r) => {
    draw(g, W, H, r)
    const src = g.getImageData(0, 0, W, H).data, out = g.createImageData(W, H)
    const at = (x: number, y: number) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength
      const l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4
      out.data[i] = (dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255
    }
    g.putImageData(out, 0, 0)
  }, false)
}
/** Soft uneven patches without edges, wrapping round so that the picture repeats cleanly. */
export function clouds(g: CanvasRenderingContext2D, w: number, h: number, rand: () => number, count: number, size: number, alpha: number) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w, y = rand() * h, r = size * (0.4 + rand()), c = rand() > 0.5 ? '255,255,255' : '0,0,0', a = alpha * rand()
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
      q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`)
      g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2)
    }
  }
}
