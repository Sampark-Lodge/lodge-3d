// Checks the running site (dev server on 5180): walking routes, buttons, errors, phone and desktop pictures.
import { chromium } from '@playwright/test'
import { mkdirSync, rmdirSync, statSync } from 'node:fs'
const lock = '.shots-lock' + (process.env.ONLY ?? '')
for (;;) { try { mkdirSync(lock); break } catch { try { if (Date.now() - statSync(lock).mtimeMs > 120000) rmdirSync(lock) } catch {} await new Promise((r) => setTimeout(r, 500)) } }
process.on('exit', () => { try { rmdirSync(lock) } catch {} })
mkdirSync('.shots/ui', { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
let bad = 0
const ok = (t, name, more = '') => { console.log(t ? 'ok  ' : 'FAIL', name, more); if (!t) bad++ }
try {
  for (const [kind, o] of [['desktop', { viewport: { width: 1280, height: 720 } }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]].filter(([k]) => !process.env.ONLY || process.env.ONLY === k)) {
    const c = await b.newContext(o), p = await c.newPage(), errors = []
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()))
    await p.goto(process.argv[2] ?? 'http://localhost:5180/'); await p.waitForFunction('window.lodge', null, { timeout: 45000 }); await p.waitForTimeout(2500)
    await p.screenshot({ path: `.shots/ui/${kind}-home.jpg`, type: 'jpeg', quality: 85 })
    if (kind === 'desktop') {
      const routes = await p.evaluate(() => {
        const g = 0.1, key = (i, j) => i * 1000 + j, seen = new Set(), todo = []
        const add = (i, j) => { const x = i * g, n = j * g - 52; if (i < -1220 || i > 330 || j < 0 || j > 900) return; const k = key(i, j); if (seen.has(k) || !window.lodge.canStand(x, n)) return; seen.add(k); todo.push([i, j]) }
        const near = (x, n) => [Math.round(x / g), Math.round((n + 52) / g)]
        window.lodge.road(false); const shut = !window.lodge.canStand(-39.4, -12.1) && !window.lodge.canStand(-105, 5) && !window.lodge.far.visible; window.lodge.road(true)
        const marks = { garden: [8, 24.6], marriage: [5, 22.3], hallSide: [5, 16], besideAlpana: [2.15, 19], walk: [1, 12], hall: [5, 8.9], bighall: [11, 9], hallStage: [12, 12], hallAisle: [10.9, 11.6], bedroom: [6.6, 11.3], lobby: [15.4, 9.4], cornerOutside: [16, 8.1], bathroom1: [14.8, 12.8], shower: [16.6, 11.3], bathroom2: [16.7, 12.9], fooding: [2.4, 4.6], foodingEast: [24, 7.2], kitchenRow: [24, 10.1], nook: [18.8, 11.5], kitchen: [21, 13.9], passage: [18, 15.6], northPath: [12, 33.2], roadPieces: [-39.4, -12.1], outside: [-7, 20], parking: [-105, 5], parkingCorner: [-105, -40], parkingEnd: [-117, 8], parkingByWall: [-80.7, 13] }
        add(...near(...marks.walk)); while (todo.length) { const [i, j] = todo.pop(); add(i + 1, j); add(i - 1, j); add(i, j + 1); add(i, j - 1) }
        return [['(nothing of the parking before it is asked for)', shut, shut], ...Object.entries(marks).map(([m, [x, n]]) => [m, window.lodge.canStand(x, n), seen.has(key(...near(x, n)))])]
      })
      for (const [m, free, reach] of routes) ok(free && reach, `walk to ${m}`, free ? '' : '(spot is blocked)')
    }
    // turns by itself, stops on request
    const angle = () => p.evaluate(() => { const c = window.lodge.camera.position; return Math.atan2(c.z + 17, c.x - 16.5) })
    const a0 = await angle(); await p.waitForTimeout(2500); const a1 = await angle(); ok(Math.abs(a1 - a0) > 0.03, `${kind}: lodge turns`)
    await p.evaluate(() => document.querySelector('#turn').click()); await p.waitForTimeout(1500)
    const a2 = await angle(); await p.waitForTimeout(1500); ok(Math.abs(await angle() - a2) < 0.001, `${kind}: Stop turning stops it`)
    const top = await p.evaluate(() => { const e = document.querySelector('#reach'), r = e.getBoundingClientRect(), list = e.querySelector('div'), under = Math.min(...['header', '#tools'].map((q) => document.querySelector(q).getBoundingClientRect().top)); list.scrollLeft = 1e4; const last = [...e.querySelectorAll('p span')].at(-1).getBoundingClientRect(); const all = last.right <= innerWidth && last.bottom <= r.bottom; list.scrollLeft = 0; return { places: e.querySelectorAll('b').length, height: r.height, free: under >= r.bottom, all } })
    ok(top.places === 10 && top.free && top.all && top.height < (kind === 'phone' ? 55 : 60), `${kind}: travel times at the top, all can be seen`, JSON.stringify(top))
    const names = await p.locator('#areas button').allTextContents(); ok(names.length === 7, `${kind}: seven areas`)
    await p.locator('#areas button', { hasText: 'Reception' }).click(); await p.waitForTimeout(3500)
    await p.screenshot({ path: `.shots/ui/${kind}-reception.jpg`, type: 'jpeg', quality: 85 })
    ok(await p.locator('#labels, #card img').count() === 0, `${kind}: no tags on the building, no pictures in the card`)
    const card = await p.locator('#card').boundingBox(); ok(await p.locator('#walk').isVisible() && card.height < (kind === 'phone' ? 130 : 260), `${kind}: small card with Walk inside`, `${Math.round(card.width)} x ${Math.round(card.height)}`)
    if (kind === 'desktop') {
      await p.locator('#film').click(); const seen = new Set()
      const films = await p.evaluate(() => window.lodge.films); for (let i = 0; i < films; i++) { await p.waitForFunction(() => { const i = document.querySelector('#big img'); return i.complete && i.naturalWidth > 0 }, null, { timeout: 5000 }).catch(() => {}); seen.add(await p.evaluate(() => { const i = document.querySelector('#big img'); return i.naturalWidth ? i.src : '' })); if (i === 1) await p.screenshot({ path: '.shots/ui/desktop-film.jpg', type: 'jpeg', quality: 85 }); await p.locator('#next').click() }
      ok(films > 0 && seen.size === films && !seen.has(''), 'desktop: all realistic pictures load', String(films)); await p.locator('#big button', { hasText: 'Close' }).click()
    }
    await p.locator('#walk').click(); await p.waitForTimeout(1200)
    await p.screenshot({ path: `.shots/ui/${kind}-walk.jpg`, type: 'jpeg', quality: 85 })
    const x0 = await p.evaluate(() => window.lodge.me.x)
    if (kind === 'desktop') { await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW') }
    else { const s = await p.locator('#stick').boundingBox(); await p.locator('#stick').dispatchEvent('pointerdown', { pointerId: 1, clientX: s.x + 60, clientY: s.y + 15, bubbles: true }); await p.waitForTimeout(1500) }
    ok(Math.abs(await p.evaluate(() => window.lodge.me.x) - x0) > 0.3, `${kind}: walking moves`)
    ok(await p.locator('#road').isVisible(), `${kind}: road offered while walking`)
    if (kind === 'phone') { await p.locator('#stick').dispatchEvent('pointerup', { pointerId: 1 }); await p.waitForTimeout(800) }
    await p.locator('#road').click(); ok(await p.evaluate(() => window.lodge.canStand(-39.4, -12.1)), `${kind}: road opens`)
    await p.locator('#exit').click(); await p.locator('#evening').click(); await p.locator('#home').click(); await p.waitForTimeout(3500)
    await p.screenshot({ path: `.shots/ui/${kind}-evening.jpg`, type: 'jpeg', quality: 85 })
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${kind}: nothing sticks out sideways`)
    ok(!errors.length, `${kind}: no errors`, errors.slice(0, 4).join(' | '))
    await c.close()
  }
  // the photorealistic look, drawn small in software: every step runs, the page shows through around the lodge, controls work
  if (!process.env.ONLY || process.env.ONLY === 'full') {
    const p = await b.newPage({ viewport: { width: 320, height: 180 } }), errors = []
    p.on('console', (m) => /error/i.test(m.type() + m.text().slice(0, 200)) && errors.push(m.text().slice(0, 300))); p.on('pageerror', (e) => errors.push(e.message))
    await p.goto('http://localhost:5180/?look=full&small'); await p.waitForFunction('window.lodge', null, { timeout: 60000 }); await p.waitForFunction('window.lodge.baked()', null, { timeout: 15000 }).catch(() => {})
    const look = (n, set) => p.evaluate(async ([n, set]) => { const l = window.lodge; eval(set); l.still(n); await new Promise((r) => requestAnimationFrame(r)); l.still(n); const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); g.drawImage(l.renderer.domElement, 0, 0, 320, 180); const d = g.getImageData(0, 0, 320, 180).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]; return { corner: d[3], middle: d[(90 * 320 + 160) * 4 + 3], light: sum / (320 * 180 * 3) } }, [n, set])
    ok(await p.evaluate(() => window.lodge.baked()), 'full: baked light is loaded')
    const home = await look(3, 'l.view([-31,-25,27],[16.5,17,-4])'); ok(home.corner === 0 && home.middle === 255, 'full: lodge before the white page', JSON.stringify(home))
    const hall = await look(3, 'l.stand(4.2,8.9,1.6,-1.5,0)'); ok(hall.corner === 255 && hall.light > 35 && hall.light < 190, 'full: reception is well lit', JSON.stringify(hall))
    const open = await look(3, 'l.view([4,0.5,13],[10.6,11,0.5],false)'); ok(open.light > 35, 'full: roof lifted', JSON.stringify(open))
    await p.evaluate(() => { window.lodge.view([4, 0.5, 13], [10.6, 11, 0.5]); document.querySelector('#evening').click() }); const night = await look(3, 'l.stand(5,23.1,1.6,0,0)'); ok(night.light > 4 && night.light < 170, 'full: night lights', JSON.stringify(night))
    ok(await p.evaluate(async () => { const l = window.lodge; l.view([-31, -25, 27], [16.5, 17, -4]); l.turn(true); const x = l.camera.position.x; for (let i = 0; i < 40 && l.camera.position.x === x; i++) await new Promise((r) => setTimeout(r, 250)); return l.camera.position.x !== x }), 'full: turns with motion blur')
    ok(!errors.length, 'full: no errors', errors.slice(0, 3).join(' | '))
  }
} finally { await b.close() }
process.exitCode = bad ? 1 : 0
