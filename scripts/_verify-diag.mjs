import fs from 'node:fs'
const f = 'scripts/_recent-drag-verify.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const after = await recentTitles()`,
  `const storedOrder = await page.evaluate(() => localStorage.getItem('dsh.talk-map.order.v1'))
const after = await recentTitles()`,
)
t = t.replace(
  `console.log(JSON.stringify({ before, dragPath, after, changed`,
  `console.log('storedOrder =', storedOrder)
console.log(JSON.stringify({ before, dragPath, after, changed`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('加 storedOrder 读取')
