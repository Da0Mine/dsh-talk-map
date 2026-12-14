import fs from 'node:fs'
const f = 'scripts/_real-dnd.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`  out.events = await page.evaluate(() => window.__drag.slice(0, 40))`, `  out.events = await page.evaluate(() => window.__drag.slice(0, 40))
  out.dndLog = await page.evaluate(() => (globalThis.__dndLog ?? []).slice(0, 20))`)
fs.writeFileSync(f, t, 'utf8')
