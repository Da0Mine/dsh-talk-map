import fs from 'node:fs'
const f = 'src/client/index.ts'
let t = fs.readFileSync(f, 'utf8')
const before = `export const inject = ['slots', 'sessions', 'workspaces']`
if (!t.includes(before)) throw new Error('inject line missing')
t = t.replace(before, `export const inject = ['slots', 'sessions', 'workspaces', 'layout', 'uiWorkspace']`)
fs.writeFileSync(f, t, 'utf8')
console.log('inject 增加 layout / uiWorkspace')
