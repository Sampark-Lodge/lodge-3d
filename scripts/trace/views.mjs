/** Pictures to trace: camera and target as [x, n, h] in plan metres. `open` = roof lifted; sky: false = before the white page with golden rays. */
const inside = { exposure: 1.7, samples: 32, bounces: 7, density: 0.005, fov: 68, cap: 12, light: { lamp: 45 } }
export const VIEWS = {
  lodge: { from: [-31, -25, 27], to: [16.5, 17, -4], fov: 50, sky: false, density: 0, samples: 28, exposure: 0.95 },
  gates: { from: [-15, -7.5, 7.5], to: [4.5, 13, 1.6], fov: 50, samples: 28, exposure: 0.9 },
  garden: { from: [8.6, 24.4, 1.55], to: [3.2, 31.5, 0.75], fov: 62, samples: 28, exposure: 1.25 },
  marriage: { ...inside, from: [8.6, 23.1, 1.65], to: [4.2, 17.6, 1.05] },
  stage: { ...inside, from: [10.35, 8.3, 1.55], to: [11, 14.2, 1.3], fov: 70, light: { lamp: 170 }, exposure: 2.7 },
  hall: { ...inside, from: [4.2, 8.9, 1.55], to: [13, 9.6, 1.35], fov: 72, light: { lamp: 170 }, exposure: 2.1 },
  fooding: { ...inside, from: [2.6, 1.3, 1.7], to: [16, 5, 0.9], fov: 66 },
  open: { from: [4, 0.5, 13], to: [10.6, 11, 0.5], fov: 50, open: true, sky: false, density: 0, samples: 28, exposure: 0.95 },
}
