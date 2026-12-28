// One full turn of the lodge island as see-through frames: node scripts/turntable.mjs [frames 240] [first 0] [last frames]   (dev server on 5180; frames in .shots/turn)
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
const frames = Number(process.argv[2] ?? 240), first = Number(process.argv[3] ?? 0), last = Number(process.argv[4] ?? frames), W = 512, H = 320
mkdirSync('.shots/turn', { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log('ERROR', e.message))
  await p.goto('http://localhost:5180/?look=full&small'); await p.waitForFunction('window.lodge?.baked()', null, { timeout: 60000 })
  await p.evaluate(async () => { window.lodge.still(1); await new Promise((r) => requestAnimationFrame(r)); window.lodge.still(1) })
  const t = Date.now()
  for (let i = first; i < last; i++) {
    const png = await p.evaluate(async ([a, W, H]) => {
      const l = window.lodge, R = 66; l.view([16.5 - Math.cos(a) * R, 17 - Math.sin(a) * R, 27], [16.5, 17, -4], true, 50); await new Promise((r) => requestAnimationFrame(r)); l.still(1)
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(l.renderer.domElement, 0, 0, W, H); return c.toDataURL('image/png').slice(22)
    }, [i / frames * Math.PI * 2 + 0.72, W, H])
    writeFileSync(`.shots/turn/${String(i).padStart(4, '0')}.png`, Buffer.from(png, 'base64'))
  }
  console.log('ms per frame', Math.round((Date.now() - t) / (last - first)))
} finally { await b.close() }
