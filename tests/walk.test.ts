import { expect, test } from 'vitest'
import { canStand, move } from '../src/walk'
import { BAYS, FOODING, KITCHEN, LODGING, MARRIAGE, PILLARS, RECEPTION, SITE, floorAt } from '../src/layout'
const wall = [{ x0: 1, x1: 1.2, n0: -5, n1: 5 }]
test('a wall stops the walker, who slides along it', () => {
  let p = { x: 0, n: 0 }
  for (let i = 0; i < 40; i++) p = move(wall, p.x, p.n, 0.1, 0.05)
  expect(p.x).toBeLessThan(1 - 0.24); expect(p.n).toBeCloseTo(2, 5)
  expect(canStand(wall, 1.1, 0)).toBe(false)
})
test('gates fill every bay and pillars run along the whole front', () => {
  expect(BAYS).toHaveLength(PILLARS.length - 1)
  expect([...PILLARS].sort((a, b) => a - b)).toEqual(PILLARS)
  expect(PILLARS.at(-1)).toBeLessThanOrEqual(SITE.length)
})
test('areas do not overlap and stay on the plot', () => {
  expect(RECEPTION.n0).toBe(FOODING.n1); expect(MARRIAGE.n0).toBeGreaterThanOrEqual(RECEPTION.n1); expect(LODGING.x0).toBe(MARRIAGE.x1)
  expect(KITCHEN.x1).toBe(SITE.depth); expect(LODGING.n1).toBeLessThan(SITE.length)
})
test('the reception floor is raised, the halls are level', () => { expect(floorAt(5, 9)).toBe(0.15); expect(floorAt(5, 3)).toBe(0) })
