/** The marked areas: name, where the camera goes, where a walk starts. */
export interface Area {
  id: string; name: string; text: string
  /** Camera from [x, n, h] looking at [x, n, h], with the roof lifted. */
  look: [[number, number, number], [number, number, number]]
  /** Walk start: x, n and the point looked at (x, n). */
  walk: [number, number, number, number]
  box: [number, number, number, number] // x0, x1, n0, n1
  /** Camera for upright phones, when `look` is too wide for them. */
  tall?: [[number, number, number], [number, number, number]]
}
export const AREAS: Area[] = [
  { id: 'garden', name: 'Garden', text: 'Open lawn with flower pots and its own gates to the road.', look: [[-7, 39, 11], [5, 28.5, 0]], walk: [8, 24.6, 3, 31], box: [0, 9.5, 23.4, 34] },
  { id: 'marriage', name: 'Marriage area', text: 'Covered hall with the alpana floor, open to the garden. The wedding setting is an example.', look: [[-8, 26, 10], [5, 19, 0.5]], walk: [5, 23.1, 4.7, 16], box: [0, 9.5, 14.9, 23.4] },
  { id: 'reception', name: 'Reception', text: 'Air-conditioned hall, wash lobby and guest room. The wedding stage is an example.', look: [[4, 0.5, 13], [10.6, 11, 0.5]], walk: [4.4, 8.8, 13, 8.9], box: [1.9, 17.7, 7.4, 14.5] },
  { id: 'fooding', name: 'Fooding area', text: 'Long dining hall beside the lane, open to the breeze.', look: [[9, -9, 11], [16, 4.5, 0]], walk: [2.4, 4.6, 16, 4.2], box: [0, 28.7, 0, 7.4] },
  { id: 'kitchen', name: 'Kitchen', text: 'High shed with washing line, drain and side entrance.', look: [[26, 21, 12], [23.2, 12.4, 0]], walk: [21, 13.9, 27, 12], box: [17.7, 28.7, 10.4, 14.8] },
  { id: 'lodging', name: 'Extra lodging', text: 'Guest building with its own gate, also reached by the blue stair and bridge.', look: [[-6, 37, 13], [13, 25, 3]], walk: [18, 15.6, 12, 15.4], box: [9.5, 17.3, 17.1, 32.4] },
  { id: 'parking', name: 'Parking', text: 'Open ground for guests’ vehicles. The road starts at the small front gate.', look: [[-62, -108, 52], [-46, -4, -4]], tall: [[-152, -40, 52], [-66, -8, -2]], walk: [-64, -25.3, -90, -18], box: [-121.5, -68.5, -44.6, 22] },
]
/** Ray-traced pictures in public/film, made with scripts/trace. */
export const FILMS: { id: string; text: string }[] = [
  { id: 'lodge', text: 'The whole lodge' }, { id: 'gates', text: 'Front with the gates' },
  { id: 'stage', text: 'Wedding stage in the reception hall' }, { id: 'hall', text: 'Reception, from the main door' },
  { id: 'marriage', text: 'Marriage area with the ceremony place' }, { id: 'garden', text: 'Garden' },
  { id: 'fooding', text: 'Fooding area' }, { id: 'open', text: 'Reception with the roof lifted' },
]
