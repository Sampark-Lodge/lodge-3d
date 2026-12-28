/** Everything outside the rooms and halls: ground, boundary walls and gates, roofs, the lodging building and the floating islands. */
import type { Site } from './kit'
import { boundary } from './outside/boundary'
import { ground } from './outside/ground'
import { lodgeIsland, parkingIsland } from './outside/islands'
import { lodging } from './outside/lodging'
import { parking } from './outside/parking'
import { roofs } from './outside/roofs'

export function buildOutside(s: Site) {
  ground(s)
  boundary(s)
  roofs(s)
  lodging(s)
  lodgeIsland(s)
  parkingIsland(s.far)
  parking(s.far)
}
