/** Everything inside the walls: floors, reception rooms, fooding area, kitchen, passage and marriage area. */
import * as THREE from 'three'
import { at, type Site } from './kit'
import { CONCRETE, TILES, flat } from './inside/common'
import { fooding } from './inside/fooding'
import { Fans, Furniture } from './inside/furniture'
import { kitchen } from './inside/kitchen'
import { marriage } from './inside/marriage'
import { passage } from './inside/passage'
import { reception } from './inside/reception'
import { rooms } from './inside/rooms'

/** Concrete everywhere under cover, patterned tiles only in the front strip along the road, up to the reception's front wall (owner's marking). Rectangles do not overlap the buildings or each other. */
function floors(s: Site) {
  const H = 0.012
  const concrete: [number, number, number, number][] = [
    [3.4, 28.7, 0, 7.4],
    [13.9, 17.7, 7.4, 8.75], [17.7, 28.7, 7.4, 14.5], [17.7, 28.7, 14.5, 14.9], [0, 9.5, 14.9, 17.1], [9.5, 17.7, 14.5, 17.1], [17.7, 28.7, 14.9, 17.1], [17.3, 28.7, 17.1, 23.4],
    [0, 9.5, 17.1, 23.4],
  ]
  for (const [x0, x1, n0, n1] of concrete) flat(s.base, CONCRETE, x0, x1, n0, n1, H)
  const tiles: [number, number, number, number][] = [[0, 3.4, 0, 10.3], [0, 1.9, 10.3, 14.9], [1.9, 3.4, 14.5, 14.9], [3.4, 9.5, 14.5, 14.9]]
  for (const [x0, x1, n0, n1] of tiles) flat(s.base, n0 >= 14.5 && x0 >= 1.9 ? CONCRETE : TILES, x0, x1, n0, n1, H)
}

function lamps(s: Site) {
  const spots: [number, number, number, number][] = [
    [5.6, 8.9, 2.7, 9], [10.9, 11.2, 2.6, 16], [5.8, 12.3, 2.5, 9], [15.8, 9.5, 2.5, 7],
    [1.2, 11.2, 3.1, 12], [8.5, 4.2, 3.0, 20], [20, 5, 3.0, 20], [4.6, 19, 3.2, 22], [23, 12.4, 3.2, 18],
  ]
  for (const [x, n, h, power] of spots) {
    const l = new THREE.PointLight('#ffd9a3', power, 11, 1.7)
    l.position.copy(at(x, n, h))
    s.lamps.push(l)
  }
}

export function buildInside(s: Site) {
  const furniture = new Furniture(), fans = new Fans()
  floors(s)
  reception(s)
  rooms(s, fans)
  fooding(s, furniture, fans)
  kitchen(s)
  passage(s)
  marriage(s, furniture, fans)
  furniture.place(s)
  fans.place(s)
  lamps(s)
}
