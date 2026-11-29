import fs from 'node:fs'
const f = 'scripts/_promote-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `await page.evaluate(() => { const panel = document.querySelector('[class*="statusRailPanel"]'); if (panel !== null) panel.scrollTop = panel.scrollHeight })
await page.waitForTimeout(400)
const headAtBottom = await railHead()`,
  `const scrollInfo = await page.evaluate(() => {
  const panel = document.querySelector('[class*="statusRailPanel"]')
  if (panel === null) return null
  panel.scrollTop = panel.scrollHeight
  const head = document.querySelector('[class*="statusRailRecentHead"]')
  return {
    scrollTop: panel.scrollTop,
    scrollHeight: panel.scrollHeight,
    clientHeight: panel.clientHeight,
    recentHeadTop: head === null ? null : Math.round(head.getBoundingClientRect().top),
    panelTop: Math.round(panel.getBoundingClientRect().top),
  }
})
await page.waitForTimeout(400)
const headAtBottom = await railHead()`,
)
t = t.replace(`console.log(JSON.stringify({ before, clicked, afterPromote, headAtBottom, errs }, null, 1))`,
  `console.log(JSON.stringify({ before, clicked, afterPromote, scrollInfo, headAtBottom, errs }, null, 1))`)
fs.writeFileSync(f, t, 'utf8')
console.log('加滚动诊断')
