import fs from 'node:fs'
const f = 'scripts/_view-clears-mark.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const immediate = await marked()`,
  `const harnessKeys = await page.evaluate(() => Object.keys(window.__harness ?? {}))
const immediate = await marked()`,
)
t = t.replace(
  `const afterClick = { clicked, immediate, later: await marked(),`,
  `const afterClick = { clicked, harnessKeys, immediate, later: await marked(),`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('输出 harness 键')
