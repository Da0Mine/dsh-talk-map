import fs from 'node:fs'
const f = 'scripts/_perf-open.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`const button = document.querySelector('[class*="tm_sidebarEntry"]')`, `const button = document.querySelector('[class*="tm_toggleButton"], [class*="tm_sidebarEntry"]')`)
fs.writeFileSync(f, t, 'utf8')
console.log('选择器已修')
