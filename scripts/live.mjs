// Visits the public site once as a phone and once as a computer: node scripts/live.mjs
import { chromium } from '@playwright/test'
const URL = 'https://sampark-lodge.github.io/lodge-3d/', b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
let bad = 0; const ok = (v, t) => { console.log(v ? 'ok  ' : 'FAIL', t); if (!v) bad++ }
try {
  for (const [kind, o] of [['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['desktop', { viewport: { width: 1000, height: 620 } }]]) {
    const p = await b.newPage(o), errors = [], t = Date.now()
    p.on('pageerror', (e) => errors.push(e.message)); p.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()))
    await p.goto(URL); await p.waitForFunction(() => window.lodge && document.querySelectorAll('#areas button').length === 7, null, { timeout: 40000 }); console.log(kind, 'ready after', Date.now() - t, 'ms')
    await p.waitForTimeout(2500); await p.screenshot({ path: `.shots/ui/live-${kind}.jpg`, type: 'jpeg', quality: 85, timeout: 30000 })
    ok(await p.locator('#reach b').count() === 10 && await p.locator('#film, img').count() === 0, `${kind}: travel times, no pictures`)
    await p.locator('#areas button', { hasText: 'Garden' }).click(); await p.waitForTimeout(3500); ok(await p.locator('#walk').isVisible(), `${kind}: section opens`); await p.screenshot({ path: `.shots/ui/live-${kind}-garden.jpg`, type: 'jpeg', quality: 85 })
    ok((await p.request.get(URL + 'light.bin')).ok(), `${kind}: baked light is there`); ok((await p.request.get(URL + 'photos/' + 'x.jpg')).status() === 404, `${kind}: missing files are reported as missing`)
    ok(!errors.length, `${kind}: no errors ${errors.slice(0, 3)}`); await p.close()
  }
} finally { await b.close() }
process.exit(bad ? 1 : 0)
