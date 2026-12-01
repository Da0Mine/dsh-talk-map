import fs from 'node:fs'
const f = 'scripts/_perf-open.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  const button = document.querySelector('[class*="tm_toggleButton"], [class*="tm_sidebarEntry"]')
  if (button === null) return { error: 'no button' }
  button.click()`,
  `  const button = [...document.querySelectorAll('button')].find(n => (n.getAttribute('aria-label') ?? '') === '对话地图' || (n.textContent ?? '').trim() === '对话地图')
  if (button === undefined) return { error: 'no button', labels: [...document.querySelectorAll('button')].map(n => (n.getAttribute('aria-label') ?? n.textContent ?? '').trim()).slice(0, 8) }
  button.click()`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('改用 aria-label 找按钮')
