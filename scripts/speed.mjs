// Milliseconds for one picture, drawn alone. node scripts/speed.mjs [light|full]
import { chromium } from '@playwright/test'
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), t = Date.now()
  p.on('pageerror', (e) => { console.log('ERROR', e.message); process.exit(1) })
  await p.goto(`http://localhost:5180/?look=${process.argv[2] ?? 'light'}`); await p.waitForFunction('window.lodge', null, { timeout: 45000 }); console.log('ready', Date.now() - t)
  for (const [n, v] of [['above', [[-27, 0, 17], [11, 16, 1]]], ['hall', [[3.8, 8.9, 1.75], [14, 8.8, 1.7]]], ['fooding', [[2.6, 5.2, 1.7], [26, 3, 1.4]]]]) {
    await p.evaluate((v) => window.lodge.view(...v), v); await p.waitForTimeout(600)
    const r = await p.evaluate(() => [window.lodge.now(), window.lodge.now(), window.lodge.now()].map(Math.round)); console.log(n, r.join(' '), 'ms')
  }
} finally { await b.close() }
