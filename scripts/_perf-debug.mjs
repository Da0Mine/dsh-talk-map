import fs from 'node:fs'
const f = 'scripts/_perf-open.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `console.log(JSON.stringify({ seeded, measured, errs }, null, 1))`,
  `const dbg = await page.evaluate(() => ({
  cardsInState: Object.keys(window.__harness.state().cards ?? {}).length,
  nodes: document.querySelectorAll('.react-flow__node').length,
  open: document.querySelector('[class*="tm_mapPanel"]') !== null || document.querySelector('.react-flow') !== null,
}))
console.log(JSON.stringify({ seeded, measured, dbg, errs }, null, 1))`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('加状态输出')
