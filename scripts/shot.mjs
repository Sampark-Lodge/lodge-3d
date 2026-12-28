// Pictures for checking. node scripts/shot.mjs <folder> name:x,n,h,tx,tn,th[,noroof][,fov=70] ...   (dev server must run on 5180)
// Waits for its turn, so that only one 3D browser runs at a time.
import { chromium } from '@playwright/test'
import { mkdirSync, rmdirSync, statSync } from 'node:fs'
const [out, ...views] = process.argv.slice(2), lock = '.shots-lock'
for (;;) { try { mkdirSync(lock); break } catch { try { if (Date.now() - statSync(lock).mtimeMs > 120000) rmdirSync(lock) } catch {} await new Promise((r) => setTimeout(r, 500)) } }
process.on('exit', () => { try { rmdirSync(lock) } catch {} })
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage({ viewport: { width: Number(process.env.WIDE ?? 960), height: Number(process.env.WIDE ?? 960) * 9 / 16 } })
  p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text())); p.on('pageerror', (e) => { console.log('ERROR', e.message); process.exit(1) })
  const t = Date.now(); await p.goto('http://localhost:5180/?look=' + (process.env.LOOK ?? 'light') + '&small'); await p.waitForFunction('window.lodge', null, { timeout: 45000 }); console.log('ready ms', Date.now() - t)
  await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}' })
  const still = Number(process.env.STILL ?? 0) // STILL=6 with LOOK=full: averaged pictures; add ,stand to a view for the look while walking
  if (process.env.NIGHT) await p.evaluate(() => document.querySelector('#evening').click())
  for (const v of views) {
    const [name, rest] = v.split(':'), a = rest.split(','), c = a.slice(0, 6).map(Number)
    await p.evaluate(([c, r, f]) => window.lodge.view(c.slice(0, 3), c.slice(3), r, f), [c, !a.includes('noroof'), Number(a.find((s) => s.startsWith('fov='))?.slice(4) ?? 60)])
    if (a.includes('stand')) await p.evaluate(([x, n, h, X, N, H]) => window.lodge.stand(x, n, h, Math.atan2(-(X - x), N - n), Math.atan2(H - h, Math.hypot(X - x, N - n))), c)
    if (still) { await p.waitForTimeout(300); const t = Date.now(); await p.evaluate((n) => window.lodge.still(n), still); await p.evaluate(() => { const g = window.lodge.renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)) }); console.log(name, 'ms per picture', Math.round((Date.now() - t) / still)) }
    await p.waitForTimeout(still ? 50 : 700); await p.screenshot({ path: `${out}/${name}.jpg`, quality: 85, type: 'jpeg' })
  }
  console.log(JSON.stringify(await p.evaluate(() => window.lodge.info())))
} finally { await b.close() }
