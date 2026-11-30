import fs from 'node:fs'
const f = 'scripts/_queue-harness-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  footer: document.querySelectorAll('[class*="tm_sidebarEntry"],[data-harness-footer] *').length,`,
  `  footer: document.querySelectorAll('[class*="tm_sidebarEntry"],[data-harness-footer] *').length,
  footerHtml: (document.querySelector('[data-harness-footer]')?.innerHTML ?? '').slice(0, 400),
  wrap: document.querySelectorAll('[class*="toggleWrap"]').length,`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('加 footer 结构输出')
