import fs from 'node:fs'
const f = 'scripts/_real-dnd.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`  out.dndLog = await page.evaluate(() => (globalThis.__dndLog ?? []).slice(0, 20))`, `  out.startAt = await page.evaluate(() => globalThis.__dnd2 ?? null)`)
fs.writeFileSync(f, t, 'utf8')
