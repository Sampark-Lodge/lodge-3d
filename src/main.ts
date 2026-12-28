import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { AREAS, FILMS, type Area } from './areas'
import { small, touch, weak } from './device'
import { Kit, at, type Site } from './kit'
import { ROAD, onParking, onRoad, standAt } from './layout'
import { M } from './materials'
import { buildInside } from './inside'
import { buildOutside } from './outside'
import { brokenRoad } from './road'
import { canStand, move } from './walk'
import { Pipeline, type Shot } from './render/pipeline'
import { hdrSky, sunLight } from './render/sky'
import { finish, loadLight, shared } from './render/surface'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const canvas = $<HTMLCanvasElement>('#view')
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = weak ? THREE.BasicShadowMap : THREE.PCFShadowMap
renderer.shadowMap.autoUpdate = false
renderer.toneMapping = weak ? THREE.NeutralToneMapping : THREE.NoToneMapping // the pipeline has its own film look

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(50, 1, 0.08, 600)
const centre = at(16.5, 17, 1)

const lampLight = new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#fff4dd' })
// Building
const site: Site = { base: new Kit(), roof: new Kit(), far: new Kit(), tick: [], lamps: [] }
buildOutside(site)
buildInside(site)
const base = site.base.group(), roof = site.roof.group(), far = site.far.group()
scene.add(base, roof, far, ...site.lamps)

// The background is the page itself (white, golden rays: style.css), seen through the empty parts of the picture
const road = brokenRoad()
far.visible = false
scene.add(road.group)
// Light as in a film: a low warm sun from the lane side with long shadows, little fill, and a golden rim from behind
const sunDir = new THREE.Vector3()
const sun = new THREE.DirectionalLight('#fff', 3)
sun.castShadow = true
sun.shadow.mapSize.setScalar(small ? 1536 : touch || weak ? 2048 : 4096)
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 130 })
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03
sun.target.position.copy(centre)
const hemi = new THREE.HemisphereLight('#fffaf2', '#d9c9b8', 1)
/** Always stands behind the lodge as seen by the visitor, where the rays come from. */
const rim = new THREE.DirectionalLight('#ffb845', 0)
scene.add(sun, sun.target, hemi, rim)
let evening = false, walking = false
const pmrem = new THREE.PMREMGenerator(renderer)
const pipe = weak ? null : new Pipeline(renderer, scene, camera, sun)
/** Computed skies for day and evening; the first use of each takes a moment. */
const skies: { seen?: THREE.DataTexture; light?: THREE.Texture }[] = [{}, {}]
function sky() {
  const s = skies[evening ? 1 : 0]
  if (!s.seen) { s.seen = hdrSky(sunDir, weak ? 512 : 1024); if (!weak) s.light = pmrem.fromEquirectangular(s.seen).texture }
  return s
}
/** Switches the baked light between roof on and roof off, once it has been loaded. */
let baked: ((roof: boolean) => void) | null = null
/** Same colours and pictures, without shine and relief: several times quicker to draw in software. */
function simplify(groups: THREE.Object3D[]) {
  const done = new Map<THREE.Material, THREE.Material>()
  for (const g of groups) g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const m = o.material as THREE.MeshStandardMaterial
    if (!m.isMeshStandardMaterial) return
    let l = done.get(m)
    if (!l) {
      if (m === M.lamp) l = lampLight
      else l = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, side: m.side, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, alphaMap: m.alphaMap, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, depthWrite: m.depthWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits })
      if (m.metalness > 0.9) (l as THREE.MeshLambertMaterial).color.set('#aeb9bd')
      if (m.map) m.map.anisotropy = 1
      done.set(m, l)
    }
    o.material = l
  })
}

/** Eyes get used to the shade under the roofs. */
const expose = () => {
  scene.background = walking ? sky().seen! : null // from outside the lodge floats before the white page
  if (pipe) { hemi.intensity = 0; rim.intensity = walking ? 0 : evening ? 0.5 : 1.1; return }
  scene.backgroundIntensity = evening ? 0.9 : 1.6
  renderer.toneMappingExposure = evening ? 1 : walking ? 1.05 : 1
  hemi.intensity = (evening ? 0.6 : walking ? 1.25 : 0.62) * (weak ? 2.1 : 1)
  rim.intensity = walking ? 0 : evening ? 1.4 : 3.2
}
/** Shadows cover about 60 m around this point: the lodge, or where the visitor is on the way to the parking ground. */
const shaded = centre.clone()
function aimSun() {
  const d = evening ? sunDir.clone().setY(0.25).normalize() : sunDir
  sun.target.position.copy(shaded); sun.position.copy(shaded).addScaledVector(d, 60)
}
function shade(p: THREE.Vector3) {
  if (p.distanceTo(shaded) < 1) return
  shaded.copy(p); aimSun(); renderer.shadowMap.needsUpdate = true; draw()
}
function setLight() {
  const deg = THREE.MathUtils.degToRad
  const height = deg(evening ? 2 : 27), side = deg(evening ? 215 : -104) // side: from plan east, towards the garden
  sunDir.set(Math.cos(height) * Math.cos(side), Math.sin(height), -Math.cos(height) * Math.sin(side))
  sun.color.set(evening ? '#ff9d5c' : '#ffdca6'); sun.intensity = evening ? 0.5 : 6
  if (pipe) {
    scene.environment = sky().light!; scene.environmentIntensity = evening ? 0.35 : 1; scene.backgroundIntensity = evening ? 0.5 : 1
    const l = sunLight(sunDir.y); sun.color.setRGB(l[0] / l[0], l[1] / l[0], l[2] / l[0]); sun.intensity = l[0] * (evening ? 0.3 : 1)
    shared.lzGITint.value.setRGB(...(evening ? [0.07, 0.08, 0.13] : [1, 1, 1]) as [number, number, number])
  }
  aimSun()
  hemi.color.set(evening ? '#8f9ccc' : '#e9edff')
  site.lamps.forEach((l, i) => { l.visible = evening && (!weak || i % 2 === 0) })
  lampLight.emissiveIntensity = M.lamp.emissiveIntensity = pipe ? (evening ? 9 : 6) : evening ? 3 : 0.9
  expose()
  renderer.shadowMap.needsUpdate = true
  draw()
}

// Drawing only when something changes keeps weak computers and batteries cool.
let wanted = true
const draw = () => { wanted = true }
const orbit = new OrbitControls(camera, canvas)
orbit.enableDamping = true; orbit.dampingFactor = weak ? 0.3 : 0.08 // slow pictures would glide on for many seconds
orbit.maxPolarAngle = 1.8; orbit.minDistance = 4; orbit.maxDistance = 190
const TURN_SPEED = Math.PI * 2 / 70 // one turn in 70 seconds
orbit.addEventListener('change', draw)

let coarse = false
const sharpness = () => (weak ? (coarse ? 0.45 : 1) : Math.min(devicePixelRatio, touch ? 1.6 : 2))
function size() {
  renderer.setPixelRatio(sharpness())
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.fov = innerWidth < innerHeight ? 64 : 50
  camera.updateProjectionMatrix(); pipe?.size(); draw()
}
addEventListener('resize', size)

if (weak) simplify([base, roof, far, road.group])
else { for (const g of [base, roof, far, road.group]) finish(g); loadLight().then((f) => { baked = f; baked?.(roof.visible); draw() }) }

// Flying between views
let flight: { t: number; p0: THREE.Vector3; p1: THREE.Vector3; q0: THREE.Vector3; q1: THREE.Vector3 } | null = null
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
function fly(p: THREE.Vector3, q: THREE.Vector3, now = calm) {
  if (camera.aspect < 1) p = q.clone().add(p.clone().sub(q).multiplyScalar(1.35))
  flight = { t: now ? 1 : 0, p0: camera.position.clone(), p1: p, q0: orbit.target.clone(), q1: q }
  draw()
}
const home = (now = false) => { choose(null); shade(centre); fly(at(-31, -25, 27), at(16.5, 17, -4), now) }

// The whole lodge turns slowly until the visitor stops it
let turning = !calm
function turn(on: boolean) { turning = on; $('#turn').textContent = on ? 'Stop turning' : 'Turn slowly'; draw() }
$('#turn').onclick = () => { if (turning && !area) return turn(false); if (area) home(); turn(true) }
canvas.addEventListener('pointerdown', () => { if (turning && !walking && !area) turn(false) })

// Nothing is seen of the parking until somebody asks for it: then its island rises out of the depth, and the road puts itself together
let grown = 0
function grow() {
  far.visible = ROAD.on
  far.position.y = -70 * (1 - Math.min(1, grown / 0.5)) ** 3
  road.show(ROAD.on ? Math.max(0, (grown - 0.3) / 0.7) : 0)
  if (grown === 0 || grown === 1) renderer.shadowMap.needsUpdate = true
}
function openRoad(on: boolean) {
  if (on === ROAD.on) return
  ROAD.on = on; grown = on && calm ? 1 : 0; grow(); $('#road').hidden = on; draw()
}

// Areas, labels, card
let area: Area | null = null
const labels = AREAS.map((a) => {
  const b = document.createElement('button'); b.textContent = a.name; b.tabIndex = -1; b.onclick = () => open(a); $('#labels').append(b)
  const n = document.createElement('button'); n.textContent = a.name; n.setAttribute('aria-pressed', 'false'); n.onclick = () => open(a); $('#areas').append(n)
  return { a, b, n, p: at(...a.label) }
})
/** Large pictures: real photos one by one, the ray-traced views as a series. */
let series: { src: string; text: string }[] = [], shown = 0
function showPicture(list: typeof series, i: number) {
  series = list; shown = (i + list.length) % list.length
  const img = $<HTMLImageElement>('#big img'); img.src = list[shown].src; img.alt = $('#big figcaption').textContent = list[shown].text
  $('#before').hidden = $('#next').hidden = list.length < 2
  if (!$<HTMLDialogElement>('#big').open) $<HTMLDialogElement>('#big').showModal()
}
const films = () => FILMS.map((f) => ({ src: `film/${f.id}.jpg`, text: `${f.text} (computer picture)` }))
$('#before').onclick = () => showPicture(series, shown - 1); $('#next').onclick = () => showPicture(series, shown + 1)
$('#big').addEventListener('keydown', (e) => { if (series.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) showPicture(series, shown + (e.key === 'ArrowLeft' ? -1 : 1)) })
$('#film').onclick = () => showPicture(films(), 0)
$('#rendered').onclick = () => showPicture(films(), Math.max(0, FILMS.findIndex((f) => f.area === area?.id)))
function choose(a: Area | null) {
  area = a; openRoad(a?.id === 'parking')
  $('#turn').textContent = turning && !a ? 'Stop turning' : 'Turn slowly'
  for (const l of labels) l.n.setAttribute('aria-pressed', String(l.a === a))
  $('#card').hidden = !a
  if (!a) return
  $('#card h2').textContent = a.name; $('#card p').textContent = a.text
  $('#photos').hidden = !a.photos.length; $('#rendered').hidden = !FILMS.some((f) => f.area === a.id)
  $('#walk').textContent = a.id === 'parking' ? 'Walk to the parking' : 'Walk inside'
  $('#photos').replaceChildren(...a.photos.map((id) => {
    const b = document.createElement('button'), i = new Image(); i.src = `photos/${id}.jpg`; i.alt = `Real photo: ${a.name}`; i.loading = 'lazy'
    b.append(i); b.onclick = () => showPicture([{ src: i.src, text: i.alt }], 0)
    return b
  }))
}
const outdoors = (a: Area) => a.id === 'garden' || a.id === 'lodging' || a.id === 'parking'
const yard = at(-94, -16, 1)
function open(a: Area) { choose(a); shade(a.id === 'parking' ? yard : centre); lift(!outdoors(a)); const [p, q] = camera.aspect < 1 && a.tall ? a.tall : a.look; fly(at(...p), at(...q)) }
function lift(on: boolean) {
  roof.visible = !on; baked?.(!on)
  $('#roof').setAttribute('aria-pressed', String(on)); $('#roof').textContent = on ? 'Put the roof back' : 'Lift the roof'
  renderer.shadowMap.needsUpdate = true; draw()
}

// Walking
const blocks = [...site.base.blocks, ...site.roof.blocks, ...site.far.blocks]
const EYE = 1.6
const me = { x: 0, n: 0, h: EYE, yaw: 0, pitch: 0 }
const keys = new Set<string>(), stick = { x: 0, y: 0 }
function startWalk(a: Area) {
  walking = true; expose(); flight = null; orbit.enabled = false; lift(false)
  document.body.classList.add('walking')
  $('#walkbar').hidden = false; $('#stick').hidden = !touch
  const [x, n, tx, tn] = a.walk
  Object.assign(me, { x, n, yaw: Math.atan2(-(tx - x), tn - n), pitch: -0.04, h: EYE + standAt(x, n) })
  const hint = $('#hint'); hint.hidden = false; hint.textContent = touch ? 'Drag to look around' : 'Arrow keys or W A S D to walk, drag to look'
  setTimeout(() => { hint.hidden = true }, 6000)
  canvas.tabIndex = 0; canvas.focus(); draw()
}
function stopWalk() {
  walking = false; expose(); orbit.enabled = true; keys.clear(); stick.x = stick.y = 0
  document.body.classList.remove('walking')
  $('#walkbar').hidden = $('#stick').hidden = $('#hint').hidden = true
  if (area) open(area); else home()
}
addEventListener('keydown', (e) => { if (!walking) return; if (e.key === 'Escape') return stopWalk(); if (/^(Arrow|Key[WASD])/.test(e.code)) { keys.add(e.code); e.preventDefault(); draw() } })
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => keys.clear())
let drag: { id: number; x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => { if (walking) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId) } })
canvas.addEventListener('pointermove', (e) => {
  if (!walking || drag?.id !== e.pointerId) return
  me.yaw += (e.clientX - drag.x) * 0.0042; me.pitch = THREE.MathUtils.clamp(me.pitch + (e.clientY - drag.y) * 0.0036, -1.2, 1.3)
  drag.x = e.clientX; drag.y = e.clientY; draw()
})
canvas.addEventListener('pointerup', () => { drag = null }); canvas.addEventListener('pointercancel', () => { drag = null })
const pad = $('#stick'), knob = $('#stick i')
const setStick = (e: PointerEvent | null) => {
  if (!e) stick.x = stick.y = 0
  else { const r = pad.getBoundingClientRect(); const x = (e.clientX - r.left - 60) / 45, y = (e.clientY - r.top - 60) / 45, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = -y / l }
  knob.style.transform = `translate(${stick.x * 40}px,${-stick.y * 40}px)`; draw()
}
pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); setStick(e) })
pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) setStick(e) })
pad.addEventListener('pointerup', () => setStick(null)); pad.addEventListener('pointercancel', () => setStick(null))

function step(dt: number) {
  const k = (...c: string[]) => (c.some((x) => keys.has(x)) ? 1 : 0)
  const f = k('ArrowUp', 'KeyW') - k('ArrowDown', 'KeyS') + stick.y, s = k('KeyD') - k('KeyA') + stick.x, r = k('ArrowLeft') - k('ArrowRight')
  me.yaw += r * dt * 1.6
  // Slow pictures must not mean slow walking; small steps keep walkers out of the walls.
  const parts = Math.ceil(dt / 0.05), l = Math.max(1, Math.hypot(f, s)), v = 2.1 * dt / l / parts
  if (f || s) for (let i = 0; i < parts; i++) Object.assign(me, move(blocks, me.x, me.n, (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) * v, (Math.cos(me.yaw) * f + Math.sin(me.yaw) * s) * v))
  shade(me.x > -14 ? centre : at(Math.round(me.x / 22) * 22, Math.round(me.n / 22) * 22, 1))
  const goal = EYE + standAt(me.x, me.n)
  me.h += (goal - me.h) * Math.min(1, dt * 9)
  camera.position.copy(at(me.x, me.n, me.h)); camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ')
  const here = AREAS.find(({ box: b }) => me.x >= b[0] && me.x <= b[1] && me.n >= b[2] && me.n <= b[3])
  $('#where').textContent = here?.name ?? (me.x < 0 && onRoad(me.x, me.n) && !onParking(me.x, me.n) ? 'Road to the parking' : me.x < 0 || me.n < 0 || me.x > 33.8 || me.n > 34 ? 'Outside the lodge' : 'Passage')
  return !!(f || s || r) || Math.abs(goal - me.h) > 0.002
}

$('#roof').onclick = () => lift(roof.visible)
$('#evening').onclick = () => { evening = !evening; $('#evening').setAttribute('aria-pressed', String(evening)); setLight() }
$('#home').onclick = () => { lift(false); home() }
$('#close').onclick = () => choose(null)
$('#walk').onclick = () => area && startWalk(area)
$('#exit').onclick = stopWalk
$('#road').onclick = () => { openRoad(true); canvas.focus() }

const v = new THREE.Vector3()
function placeLabels() {
  const lifted = !roof.visible
  for (const l of labels) {
    v.copy(l.p); if (!lifted && !outdoors(l.a)) v.y += 3.4
    v.project(camera)
    const show = (area?.id === 'parking') === (l.a.id === 'parking') && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05
    l.b.style.display = show ? '' : 'none'
    if (show) l.b.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`
  }
}

const clock = new THREE.Clock()
const MARBLE_ROOM = AREAS.find((a) => a.id === 'reception')!.box
const shot = (dt: number): Shot => ({
  moving: walking || turning || !!flight || dt < 0.2, walking, evening, dt, exposure: evening ? (walking ? 0.85 : 2.3) : walking ? 2.1 : 0.9,
  mirror: walking ? me.x > MARBLE_ROOM[0] && me.x < MARBLE_ROOM[1] && me.n > MARBLE_ROOM[2] && me.n < MARBLE_ROOM[3] : area?.id === 'reception' && !roof.visible,
})
/** Standing still: average more pictures, as long as the graphics chip makes them quickly. */
let refineSlow = 0, refineLast = 0
function refine() {
  if (clock.elapsedTime - lastDraw < 0.25 || refineSlow > 3) return
  const now = performance.now(); if (refineLast && now - refineLast < 2000 && now - refineLast > 220) refineSlow++
  refineLast = pipe!.refine(shot(1)) ? now : 0
}
let pause = 0, rest = 0
const pixel = new Uint8Array(4)
let held = false // a test holds the finished picture
let slow = 0, frames = 0, lastMove = 0, lastDraw = 0, settle = false
function frame() {
  requestAnimationFrame(frame)
  if (held) return
  const dt = Math.min(clock.getDelta(), 0.4)
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / 1.3)
    const e = flight.t * flight.t * (3 - 2 * flight.t)
    camera.position.lerpVectors(flight.p0, flight.p1, e); orbit.target.lerpVectors(flight.q0, flight.q1, e)
    if (flight.t >= 1) flight = null
    draw()
  }
  if (ROAD.on && grown < 1) { grown = Math.min(1, grown + dt / 4.5); grow(); draw() }
  // own turning, not the one of OrbitControls, which glides on after the stop
  const spin = turning && !area && !walking && !flight
  if (spin) {
    pause += dt
    if (performance.now() < rest) return
    camera.position.sub(orbit.target).applyAxisAngle(camera.up, -pause * TURN_SPEED).add(orbit.target); draw()
  }
  pause = 0
  if (walking) { if (step(dt)) draw() } else orbit.update()
  const fans = walking && !weak && slow < 12 && !calm // ceiling fans turn while walking, unless the computer is slow
  if (!wanted && !fans) {
    if (pipe) refine()
    if (coarse && clock.elapsedTime - lastMove > 0.25) { coarse = false; settle = true; renderer.setPixelRatio(sharpness()); draw() }
    return
  }
  if (weak && !coarse && !settle && frames > 3 && clock.elapsedTime - lastDraw < 0.6) { coarse = true; renderer.setPixelRatio(sharpness()) }
  if (coarse) lastMove = clock.elapsedTime
  if (!settle) lastDraw = clock.elapsedTime
  settle = false
  wanted = false
  if (fans) for (const f of site.tick) f(clock.elapsedTime)
  rim.position.copy(orbit.target).sub(camera.position).setY(0).normalize().setY(0.42)
  const began = performance.now()
  if (pipe) { pipe.render(shot(dt)); lastDraw = clock.elapsedTime } else renderer.render(scene, camera)
  if (weak && spin) {
    // wait until the picture is really done, then leave the computer free for as long, so that taps are answered
    const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pixel)
    rest = performance.now() + Math.min(250, performance.now() - began)
  }
  if (!walking) placeLabels()
  if (++frames > 5 && walking) slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 0.2)
}

size(); home(true); turn(turning); setLight(); frame()
$('#loading').style.opacity = '0'; setTimeout(() => $('#loading').remove(), 450)

// For checking pictures and tests
Object.assign(window, { lodge: { films: FILMS.length, pipe, baked: () => !!baked,
  view(p: [number, number, number], q: [number, number, number], roofOn = true, fov = 50) { held = walking = false; expose(); flight = null; turn(false); lift(!roofOn); camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(at(...p)); orbit.target.copy(at(...q)); orbit.minDistance = 0; orbit.maxPolarAngle = Math.PI; orbit.update(); draw() },
  walk: (id: string) => { const a = AREAS.find((x) => x.id === id)!; choose(a); startWalk(a) },
  still: (n: number, o: Partial<Shot> = {}) => { held = true; pipe!.size(); const g = renderer.getContext(); for (let i = 0; i < n; i++) { pipe!.refine({ ...shot(1), ...o }); renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)) } }, stand: (x: number, n: number, h: number, yaw: number, pitch: number) => { walking = true; held = false; expose(); Object.assign(me, { x, n, h, yaw, pitch }); step(0); camera.position.y = h; camera.updateMatrixWorld() }, dump: (r: boolean) => import('./render/dump').then((m) => m.dump(scene, [base, roof, far, road.group], r, skies[0].seen ?? hdrSky(sunDir), sunDir, sunLight(sunDir.y))),
  scene, renderer, camera, far, me, blocks, weak, road: openRoad, turning: () => turning && !area && !walking, turn, now: () => { const a = performance.now(); renderer.render(scene, camera); const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - a }, canStand: (x: number, n: number) => canStand(blocks, x, n), info: () => ({ ...renderer.info.render, meshes: base.children.length + roof.children.length }),
} })
