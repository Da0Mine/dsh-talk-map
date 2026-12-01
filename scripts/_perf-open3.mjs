import fs from 'node:fs'
const f = 'scripts/_perf-open2.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  const btn = [...document.querySelectorAll('button')].find(n => (n.getAttribute('aria-label') ?? '') === '对话地图')
  btn?.click()`,
  `  // The harness exposes the same toggle the plugin uses; the visible button needs the footer slot
  // which is not mounted in this page variant.
  window.__harness?.open?.()`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('改用 harness.open()')
