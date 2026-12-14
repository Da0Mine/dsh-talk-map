import fs from 'node:fs'
const f = 'src/host/routes.ts'
let t = fs.readFileSync(f, 'utf8')
const broken = `import { mkdir, readFileSync, statSync, writeFileSync } from 'node:fs'`
if (!t.includes(broken)) throw new Error('import line not found')
t = t.replace(broken, `import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'`)
fs.writeFileSync(f, t, 'utf8')
console.log('mkdir 恢复 promise 版')
