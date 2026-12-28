/** The marked areas: name, where the label stands, where the camera goes, where a walk starts, and the real photos. */
export interface Area {
  id: string; name: string; text: string
  label: [number, number, number]
  /** Camera from [x, n, h] looking at [x, n, h], with the roof lifted. */
  look: [[number, number, number], [number, number, number]]
  /** Walk start: x, n and the point looked at (x, n). */
  walk: [number, number, number, number]
  box: [number, number, number, number] // x0, x1, n0, n1
  photos: string[]
  /** Camera for upright phones, when `look` is too wide for them. */
  tall?: [[number, number, number], [number, number, number]]
}
export const AREAS: Area[] = [
  { id: 'garden', name: 'Garden', text: 'Open lawn with flower pots and its own gates to the road.', label: [4.8, 29, 2.6], look: [[-7, 39, 11], [5, 28.5, 0]], walk: [8, 24.6, 3, 31], box: [0, 9.5, 23.4, 34], photos: ['100610', '100711', '100613'] },
  { id: 'marriage', name: 'Marriage area', text: 'Covered hall with the alpana floor, open to the garden. Shown with a wedding ceremony place, as an example; the photos show it undecorated.', label: [4.8, 19.2, 3], look: [[-8, 26, 10], [5, 19, 0.5]], walk: [5, 23.1, 4.7, 16], box: [0, 9.5, 14.9, 23.4], photos: ['100722', '100754', '100558'] },
  { id: 'reception', name: 'Reception', text: 'Air-conditioned hall, wash lobby and guest room. The wedding stage is an example; the photos show the hall empty.', label: [10, 11, 3.6], look: [[4, 0.5, 13], [10.6, 11, 0.5]], walk: [4.4, 8.8, 13, 8.9], box: [1.9, 17.7, 7.4, 14.5], photos: ['101106', '101134', '101203'] },
  { id: 'fooding', name: 'Fooding area', text: 'Long dining hall beside the lane, open to the breeze.', label: [16, 3.6, 2.8], look: [[9, -9, 11], [16, 4.5, 0]], walk: [2.4, 4.6, 16, 4.2], box: [0, 28.7, 0, 7.4], photos: ['100822', '100831', '100459'] },
  { id: 'kitchen', name: 'Kitchen', text: 'High shed with washing line, drain and side entrance.', label: [24, 12.6, 3.6], look: [[26, 21, 12], [23.2, 12.4, 0]], walk: [21, 13.9, 27, 12], box: [17.7, 28.7, 10.4, 14.8], photos: ['100520', '100523'] },
  { id: 'lodging', name: 'Extra lodging', text: 'Guest building: rooms below, and upstairs half rooms, half open roof; reached by its own gate, or up the blue stair and over the bridge from the reception building.', label: [13.4, 25, 8.6], look: [[-6, 37, 13], [13, 25, 3]], walk: [18, 15.6, 12, 15.4], box: [9.5, 17.3, 17.1, 32.4], photos: ['100607', '100549', '100709'] },
  { id: 'parking', name: 'Parking', text: 'Open ground for guests’ vehicles, on its own piece of land. The road starts at the small front gate.', label: [-98, -4, 3], look: [[-62, -108, 52], [-46, -4, -4]], tall: [[-152, -40, 52], [-66, -8, -2]], walk: [-64, -25.3, -90, -18], box: [-121.5, -68.5, -44.6, 22], photos: [] },
]
/** Ray-traced pictures in public/film, made with scripts/trace. */
export const FILMS: { id: string; text: string; area?: string }[] = [
  { id: 'lodge', text: 'The whole lodge' }, { id: 'gates', text: 'Front with the gates' },
  { id: 'stage', text: 'Wedding stage in the reception hall', area: 'reception' }, { id: 'hall', text: 'Reception, from the main door' },
  { id: 'marriage', text: 'Marriage area with the ceremony place', area: 'marriage' }, { id: 'garden', text: 'Garden', area: 'garden' },
  { id: 'fooding', text: 'Fooding area', area: 'fooding' }, { id: 'open', text: 'Reception with the roof lifted' },
]
