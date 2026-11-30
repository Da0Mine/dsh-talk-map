import fs from 'node:fs'
const f = 'scripts/_queue-harness-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace("index.html?run=", "index.html?queue=1&run=")
fs.writeFileSync(f, t, 'utf8')
console.log('检查脚本加 queue=1')
