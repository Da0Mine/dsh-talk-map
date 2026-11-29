import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`  let afterMark = null\n  let afterRead = null`, `  let afterMark = null\n  let afterRead = null\n  let secondMenu = null`)
t = t.replace(`    const secondMenu = await page.evaluate(() =>`, `    secondMenu = await page.evaluate(() =>`)
fs.writeFileSync(f, t, 'utf8')
console.log('作用域已修')
