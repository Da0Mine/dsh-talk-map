import fs from 'node:fs'
const f = 'scripts/_flicker-frame-drag.mjs'
let t = fs.readFileSync(f, 'utf8')
const start = t.indexOf('const handle = await page.evaluate(() => {')
const end = t.indexOf('const out = { handle }')
if (start < 0 || end < 0) throw new Error('handle block not found')
t = t.slice(0, start) + `const handle = await page.evaluate(() => {
  const label = document.querySelector('[data-talkmap-frame] [class*="wsFrameLabel"]')
  if (label === null) return null
  const r = label.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, text: (label.textContent ?? '').slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }
})
` + t.slice(end)
fs.writeFileSync(f, t, 'utf8')
console.log('改用 wsFrameLabel 作为拖拽把手')
