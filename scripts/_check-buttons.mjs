import fs from 'node:fs'
const f = 'scripts/_queue-harness-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  wrap: document.querySelectorAll('[class*="toggleWrap"]').length,`,
  `  wrap: document.querySelectorAll('[class*="toggleWrap"]').length,
  toggleButtons: [...document.querySelectorAll('[data-harness-footer] button')].map(n => (n.textContent ?? '').trim().slice(0, 12)),
  footerRect: (() => { const el = document.querySelector('[data-harness-footer]'); if (el === null) return null; const r = el.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) } })(),`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('检查按钮与高度')
