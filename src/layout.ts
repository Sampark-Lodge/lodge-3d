/**
 * The lodge in metres, worked out from the owner's marked satellite picture (0.137 m per pixel) and photos.
 * ESTIMATED: nothing here was measured on site. Change numbers here, not in the building files.
 *
 * Plan directions: x = in from the main road (0 at the gate line), n = towards the garden (0 at the side lane), h = up.
 * Main road is along x = 0. Side lane is along n = 0.
 */
export const SITE = {
  depth: 28.7, // x of the far wall behind the fooding area and kitchen
  length: 34, // n of the wall behind the garden
  wall: 0.2,
  lodgingBack: 18.7, // x of the boundary behind the lodging
}

/** Pillars of the gate line on the main road, by n. Between them stand double gates, unless listed in gateLine. */
export const PILLARS = [0.2, 2.1, 3.7, 6.6, 10, 13.4, 16.8, 20.2, 23.5, 27, 30.4, 32, 33.8]
/** What fills each bay between PILLARS[i] and PILLARS[i+1]. Both ends alike: small gate, solid wall, then large gates (owner's word). */
export const BAYS: ('gate' | 'smallgate' | 'wall')[] = ['smallgate', 'wall', 'gate', 'gate', 'gate', 'gate', 'gate', 'gate', 'gate', 'gate', 'wall', 'smallgate']

/** Pillars of the yellow side-lane wall, by x. Bay with index LANE_GATE has a red double gate, the others a wall 1.5 m high with a barred opening above. */
export const LANE_PILLARS = [0.2, 4.2, 8.2, 12.2, 15.1, 18, 20, 22.8, 25.6, 28.5]
export const LANE_GATE = 5 // moved here on the owner's marking

export const RECEPTION = {
  x0: 1.9, x1: 17.7, n0: 7.4, n1: 14.5, // outside faces
  floor: 0.15, ceiling: 3.2, top: 4.6, // top = parapet of the flat roof under the high blue roof
  front: 3.4, // x of the wall with the big wooden door (outside face); facing the road
  verandahN: 10.3, // verandah is x0..front, verandahN..n1; open at its south end (n = verandahN)
  door: { n0: 7.9, n1: 9.7, top: 2.5 }, // big double door in the wall x = front
  hall: { x0: 3.4, x1: 8, n0: 7.4, n1: 10.3 }, // entrance hall, red south wall
  arch: 8, // teal arch across the hall at this x
  bedroom: { x0: 3.4, x1: 8, n0: 10.3, n1: 14.5 },
  big: { x0: 8, x1: 13.8, n0: 7.4, n1: 14.5, beam: 10.3 }, // big hall; red beam at n = beam
  slat: 13.8, // x of the wooden slat wall (n 7.4..10.3)
  // Blue wash lobby, inside faces. Half its first size on the owner's word: the corner between n = 7.4 and its outer wall belongs to the fooding area.
  lobby: { x0: 13.9, x1: 17.5, n0: 8.95, n1: 10.3, door: { n0: 9.03, n1: 9.8, top: 2.4 }, hallDoor: { n0: 9.05, n1: 10, top: 2.45 } },
  // Owner's sketch: bathroom 1 is an L around bathroom 2, which fills the corner towards the kitchen. Inside faces.
  bath1: { x0: 13.9, x1: 17.5, n0: 10.5, n1: 14.3, door: { x0: 14.3, x1: 15.17, top: 2.3 } }, // door from the lobby
  bath2: { x0: 15.7, x1: 17.5, n0: 12.2, n1: 14.3, wall: 0.12, door: { n0: 13.3, n1: 14.16, top: 2.3 } }, // brown door from the kitchen; its wall is outside these faces
}

export const FOODING = { x0: 0, x1: 28.7, n0: 0, n1: 7.4, deepX: 20, deepN: 10.4, ceiling: 3.5 } // for x > deepX it runs up to deepN
/** Slim cream posts of the fooding area. */
export const FOOD_POSTS: [number, number][] = [
  [2.6, 1.9], [6.4, 1.9], [10.2, 1.9], [14, 1.9], [17.8, 1.9], [21.6, 1.9], [25.4, 1.9],
  [18, 7.1], [21.8, 6.4], [25.4, 6.4],
]
/** Nook with the steel sinks, between reception and kitchen. */
export const NOOK = { x0: 17.7, x1: 20, n0: 10.4, n1: 13 }
/** Kitchen shed: the L-shape around the nook. */
export const KITCHEN = { x0: 17.7, x1: 28.7, n0: 10.4, n1: 14.8, roofLow: 3.7, roofHigh: 4.7 }
/** Open passage between reception and lodging, with the blue stair. */
export const PASSAGE = { x0: 9.3, x1: 18.7, n0: 14.5, n1: 17.1, roof: 7 }
export const STAIR = { x0: 11.2, x1: 16.4, n0: 16.1, n1: 17.1, top: 3.6 } // climbs towards the road, foot at x1
/** First-floor bridge from the reception roof to the lodging (owner's sketch): the stair comes up at its x1 side. top = floor, wall = top of its side walls. */
export const BRIDGE = { x0: 9.5, x1: 11.2, n0: 14.5, n1: 17.1, top: 3.6, wall: 4.5 }
export const MARRIAGE = { x0: 0, x1: 9.5, n0: 14.9, n1: 23.4, roofLow: 3.7, roofHigh: 4.8 }
export const GARDEN = { x0: 0, x1: 9.5, n0: 23.4, n1: 34 }
/** Blue bar beside the lodging that carries the garden's focus lights (owner's marking): runs along x from n0 to n1, lights at these n. */
export const LIGHT_BAR = { x: 8.2, n0: 23.3, n1: 33.9, h: 2.65, post: 30.4, lights: [25.8, 27.6, 29.5, 31.4] }
export const LODGING = { x0: 9.5, x1: 17.3, n0: 17.1, n1: 32.4, floor2: 3.4, roof: 6.6, parapet: 7.6, greenTo: 23.4, terrace: 24.2 } // green paint up to n = greenTo, pale beyond; n0..terrace is one storey with an open roof at bridge height, upper rooms only beyond it (owner: half and half)
/** Peak of the front gable over the tiled walk and of the high roof above the reception. */
export const ROOF = {
  skirt: 1.1, lace: 0.22,
  laneEave: 3.7, foodingInner: 4.7, // fooding roof: low at the lane, high at the reception
  gable: { n0: 7.4, n1: 14.9, peakN: 11, peak: 6, x1: 5.2 },
  high: { x0: 4.6, x1: 18.1, n0: 6.9, n1: 15, eave: 6.3, peak: 8.2 },
}

/** Height of the floor for a visitor walking about. */
export function floorAt(x: number, n: number): number {
  const r = RECEPTION
  if (x > r.lobby.x0 && n < r.lobby.n0 - 0.2) return 0
  return x > r.front && x < r.x1 && n > r.n0 && n < r.n1 ? r.floor : x > r.x0 && x <= r.front && n > r.verandahN && n < r.n1 ? r.floor : 0
}

/** Pixel of the owner's parking picture to plan metres (x, n): 0.357 m per pixel; the lodge's lane corner on the road is pixel (648.5, 79). */
export const sat = (px: number, py: number): [number, number] => [(79 - py) * 0.357, (648.5 - px) * 0.357]
/** Parking ground across the main road (in picture pixels). */
export const PARKING = {
  // the owner's second, wider outline (black, on a Google Maps picture), carried over by landmarks in both pictures (about 1 m off)
  outline: [
    [633.3, 418.3], [613, 411.2], [597.5, 395.5], [589.7, 370.6], [591, 350.7], [586.9, 339], [595.3, 336.3], [597.9, 280], [607, 290.2], [628.1, 293.2], [656.4, 290.6], [677.4, 286.6], [701, 278.3], [707.8, 273.3], [713.5, 271], [725.5, 271], [725.5, 274], [716.2, 281], [708.5, 335.8], [753.1, 339.9], [753.9, 351.8], [773, 356.4], [772.2, 395.4], [710.5, 392], [709.3, 384], [700.9, 370.6], [688.7, 368.1], [675.9, 373], [663.8, 388.1], [653.8, 409.8],
  ] as [number, number][],
}
const ground = PARKING.outline.map((p) => sat(...p))
/** Is this point on the parking ground? */
export function onParking(x: number, n: number): boolean {
  let hit = false
  for (let i = 0, j = ground.length - 1; i < ground.length; j = i++) {
    const [xi, ni] = ground[i], [xj, nj] = ground[j]
    if (ni > n !== nj > n && x < (xj - xi) * (n - ni) / (nj - ni) + xi) hit = !hit
  }
  return hit
}

// ---- the floating world: everything below is imagination, not the real place
/** An island: its middle, the distance from there to its edge in every direction, and how deep the rock hangs. */
export interface Island { x: number; n: number; depth: number; radius: (a: number) => number }
/** Ragged edge of ground ripped out of the earth: long bays, notches and small bites, in metres. */
const torn = (a: number, k: number) => {
  const s = (f: number, p: number) => Math.sin(a * f + p * k), notch = Math.max(0, s(7, 2.1) * s(3, 0.7) - 0.45) * 4.5
  return s(3, 1.3) * 0.8 + s(8, 4.2) * 0.65 + s(17, 0.4) * 0.45 + s(31, 2.9) * 0.3 + s(53, 5.1) * 0.2 - notch
}
/** Lodge island: a rounded square around the plot. */
export const ISLAND: Island = { x: 16.5, n: 17, depth: 27, radius: (a) => 29 / (Math.abs(Math.cos(a)) ** 3.2 + Math.abs(Math.sin(a)) ** 3.2) ** (1 / 3.2) + torn(a, 1) }
/** Parking island: follows the owner's outline, smoothed, a few metres wider. */
export const PARKING_ISLAND: Island = (() => {
  const x = -95, n = -9, steps = 72, turn = Math.PI * 2
  const far = Array.from({ length: steps }, (_, i) => { const a = i / steps * turn; return Math.max(12, ...ground.map(([p, q]) => { const d = Math.abs(((Math.atan2(q - n, p - x) - a + 3 * Math.PI) % turn + turn) % turn - Math.PI); return d < 0.55 ? Math.hypot(p - x, q - n) * Math.cos(d * 0.9) : 0 })) })
  const soft = far.map((_, i) => { let s = 0, w = 0; for (let j = -9; j <= 9; j++) { const f = 10 - Math.abs(j); s += far[(i + j + steps) % steps] * f; w += f } return s / w + 5.5 })
  return { x, n, depth: 20, radius: (a) => { const u = ((a / turn) % 1 + 1) % 1 * steps, i = Math.floor(u), f = u - i; return soft[i % steps] * (1 - f) + soft[(i + 1) % steps] * f + torn(a, 2.3) } }
})()
const onIsland = (o: Island, x: number, n: number, m: number) => Math.hypot(x - o.x, n - o.n) < o.radius(Math.atan2(n - o.n, x - o.x)) - m

/** Broken road between the islands: a curve from the way before the small gate to the mouth of the parking ground. `on` once a visitor has asked for it. */
export const ROAD = { on: false, half: 2.6, rise: 1.8 }
const bend: [number, number][] = [[-8, 1.2], [-34, 1.2], [-44, -25.3], [-68.5, -25.3]]
/** Points on it: x, n and how far along (0 to 1). */
export const roadPoints: [number, number, number][] = Array.from({ length: 61 }, (_, i) => {
  const t = i / 60, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [w.reduce((s, v, j) => s + v * bend[j][0], 0), w.reduce((s, v, j) => s + v * bend[j][1], 0), t]
})
export const roadHeight = (t: number) => 0.05 + ROAD.rise * Math.sin(Math.PI * t) ** 1.5
const nearest = (x: number, n: number) => {
  let best = roadPoints[0], d = Infinity
  for (const p of roadPoints) { const e = Math.hypot(p[0] - x, p[1] - n); if (e < d) { d = e; best = p } }
  return { t: best[2], d }
}
export const onRoad = (x: number, n: number, m = 0) => x > -69 && x < -7.5 && nearest(x, n).d < ROAD.half - m
/** Height a visitor stands on, broken road included. */
export function standAt(x: number, n: number): number {
  if (!ROAD.on || !onRoad(x, n)) return floorAt(x, n)
  const { t } = nearest(x, n), i = Math.round(t * 60), a = roadPoints[Math.max(0, i - 1)], b = roadPoints[Math.min(60, i + 1)]
  // between the points, so that the way up is smooth
  const along = ((x - a[0]) * (b[0] - a[0]) + (n - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)
  return roadHeight(Math.min(1, Math.max(0, a[2] + along * (b[2] - a[2]))))
}
/** Where visitors may go: the lodge island, the parking ground, and the road between them once it is there. */
export const open = (x: number, n: number) => onIsland(ISLAND, x, n, 0.5) || (ROAD.on && (onParking(x, n) || onRoad(x, n, 0.4)))
