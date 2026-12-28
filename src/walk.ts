import type { Block } from './kit'
import { open } from './layout'
export const BODY = 0.24
export const canStand = (blocks: Block[], x: number, n: number, r = BODY) => open(x, n) && !blocks.some((b) => x > b.x0 - r && x < b.x1 + r && n > b.n0 - r && n < b.n1 + r)
/** Step with sliding along walls. */
export function move(blocks: Block[], x: number, n: number, dx: number, dn: number) {
  if (canStand(blocks, x + dx, n)) x += dx
  if (canStand(blocks, x, n + dn)) n += dn
  return { x, n }
}
