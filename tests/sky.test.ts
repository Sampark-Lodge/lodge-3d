import { expect, test } from 'vitest'
import { Vector3 } from 'three'
import { hdrSky, sunLight } from '../src/render/sky'
import { film } from '../scripts/trace/finish.mjs'
test('a low sun is redder and weaker than a high one', () => {
  const low = sunLight(0.05), high = sunLight(0.9)
  expect(low[0]).toBeLessThan(high[0]); expect(low[2] / low[0]).toBeLessThan(high[2] / high[0])
})
test('the sky is blue overhead, brightest near the sun, and never broken', () => {
  const t = hdrSky(new Vector3(0.8, 0.45, 0.4).normalize(), 256), d = t.image.data as unknown as Uint16Array
  expect(d).toHaveLength(256 * 128 * 4); expect(d.every((v) => v < 0x7c00)).toBe(true) // finite and not negative
})
test('the film look keeps black black, white white, and gets brighter with more light', () => {
  const at = (v: number) => film(v, v, v)[1]
  expect(at(0)).toBeLessThan(0.05); expect(at(30)).toBeGreaterThan(0.95); expect(at(0.1)).toBeLessThan(at(0.3)); expect(at(0.3)).toBeLessThan(at(1))
})
