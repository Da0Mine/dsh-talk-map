import fs from 'node:fs'
const f = 'scripts/_view-clears-mark.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `await page.waitForTimeout(1500)
const afterClick = { clicked, marked: await marked() }`,
  `const immediate = await marked()
await page.waitForTimeout(1500)
const afterClick = { clicked, immediate, later: await marked(), store: await page.evaluate(() => localStorage.getItem('dsh.talk-map.lamp-state.v1')?.slice(0, 200) ?? null) }`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('加即时读数')
