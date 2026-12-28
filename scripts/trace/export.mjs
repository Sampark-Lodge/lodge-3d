// Saves the scene of the running site (dev server on 5180) for the path tracer: node scripts/trace/export.mjs   -> .shots/scene-roof.*, .shots/scene-open.*
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('.shots', { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage({ viewport: { width: 64, height: 36 } })
  await p.route('**/__save/*', async (r) => { writeFileSync('.shots/' + r.request().url().split('/').pop(), r.request().postDataBuffer()); await r.fulfill({ body: 'ok' }) })
  await p.goto('http://localhost:5180/?look=full&small'); await p.waitForFunction('window.lodge', null, { timeout: 60000 })
  for (const [name, roof] of [['scene-roof', true], ['scene-open', false]]) {
    const head = await p.evaluate(async ([name, roof]) => {
      window.lodge.turn(false); const d = await window.lodge.dump(roof), size = d.blob.size, part = 24e6
      for (let i = 0; i * part < size; i++) await fetch(`/__save/${name}.${i}.bin`, { method: 'POST', body: d.blob.slice(i * part, (i + 1) * part) })
      return JSON.stringify({ ...JSON.parse(d.head), parts: Math.ceil(size / part) })
    }, [name, roof])
    writeFileSync(`.shots/${name}.json`, head); const h = JSON.parse(head); console.log(name, h.count, 'triangles', h.mats.length, 'materials', h.pics.length, 'pictures')
  }
} finally { await b.close() }
