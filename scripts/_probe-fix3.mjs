import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')
const needle = 'null)}`)"'
const fixed = 'null)}`)'
if (!t.includes(needle)) throw new Error('needle missing: ' + JSON.stringify(t.slice(t.indexOf('finished 仍含该会话'), t.indexOf('finished 仍含该会话') + 120)))
t = t.replace(needle, fixed)
fs.writeFileSync(f, t, 'utf8')
console.log('已修正尾部')
