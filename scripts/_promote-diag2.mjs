import fs from 'node:fs'
const f = 'scripts/_promote-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const scrollInfo = await page.evaluate(() => {
  const panel = document.querySelector('[class*="statusRailPanel"]')
  if (panel === null) return null
  panel.scrollTop = panel.scrollHeight`,
  `const scrollInfo = await page.evaluate(() => {
  const panel = document.querySelector('[class*="statusRailPanel"]')
  if (panel === null) return null
  // The harness rarely overflows: force a short panel so the sticky header can be exercised.
  panel.style.height = '320px'
  panel.style.maxHeight = '320px'
  panel.scrollTop = panel.scrollHeight`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('强制可滚动')
