/** Dining area beside the lane: posts, ceiling with fans, tables laid for guests. */
import type { Site } from '../kit'
import { FOOD_POSTS, FOODING, RECEPTION } from '../layout'
import { M } from '../materials'
import { B, flat, W } from './common'
import { downlight } from './fittings'
import type { Fans, Furniture } from './furniture'

const C = FOODING.ceiling

export function fooding(s: Site, f: Furniture, fans: Fans) {
  const k = s.base, roof = s.roof
  for (const [x, n] of FOOD_POSTS) {
    k.rod(M.post, [x, n, 0], [x, n, C], 0.065, 10)
    B(k, 'grey', x - 0.11, x + 0.11, n - 0.11, n + 0.11, 0, 0.05)
    k.block(x - 0.07, x + 0.07, n - 0.07, n + 0.07)
  }
  // smooth white ceiling with thin outlines and lights
  flat(roof, M.ceilingWhite, 0, 28.7, 0.05, 7.4, C, true)
  flat(roof, M.ceilingWhite, 17.7, 28.7, 7.4, 10.4, C, true)
  flat(roof, M.ceilingWhite, 13.9, 17.7, 7.4, RECEPTION.lobby.n0 - 0.2, C, true) // corner beside the wash lobby
  const outline = (x0: number, x1: number, n0: number, n1: number) => {
    for (const [a, b, c, d] of [[x0, x1, n0, n0 + 0.018], [x0, x1, n1 - 0.018, n1], [x0, x0 + 0.018, n0, n1], [x1 - 0.018, x1, n0, n1]]) B(roof, 'lightGrey', a, b, c, d, C - 0.012, C - 0.002)
  }
  for (const x of [1.2, 8.2, 15.2, 22.2]) { outline(x, x + 5.6, 1.2, 6.2); outline(x + 2.3, x + 3.3, 3.2, 4.2); outline(x + 3.0, x + 4.0, 2.7, 3.5) }
  for (const x of [3, 7, 11, 15, 19, 23, 27]) for (const n of [0.7, 6.9]) downlight(roof, x, n, C - 0.004, 0.09)
  for (const x of [4.4, 8.4, 12.4, 16.4, 20, 23.6, 27]) for (const n of [2.9, 5.6]) fans.add(s, x, n, C - 0.42, C)

  // cream partition towards the kitchen
  W(k, 'x', 'cream', 'lightGrey', 20, 28.7, 10.45, 0, C, [], 0.1)

  // grey sheet ribs on the kitchen side of the partition
  for (let x = 20.3; x < 28.6; x += 0.42) B(k, 'grey', x, x + 0.05, 10.5, 10.515, 0.05, C - 0.05)

  // laid tables: straight rows, with a walk between them, along the lane and beside the reception
  const laid = (x: number, n: number) => {
    f.table(x, n)
    k.block(x - 0.72, x + 0.72, n - 0.4, n + 0.4)
    for (const dx of [-0.36, 0.36]) for (const side of [-1, 1]) {
      f.chair(x + dx, n + side * 0.62, -side * Math.PI / 2)
      k.block(x + dx - 0.24, x + dx + 0.24, n + side * 0.62 - 0.24, n + side * 0.62 + 0.24)
    }
  }
  // all three rows share one gap and the same columns, counted from the far wall (owner's wish)
  const pitch = 1.75, last = 27.6
  for (const [n, count] of [[2.95, 11], [5.4, 11], [8.85, 5]]) for (let i = 0; i < count; i++) laid(last - i * pitch, n)
  // the owner asked for the stored chairs and tables, blue tables, sofa and carpets to be left out
}
