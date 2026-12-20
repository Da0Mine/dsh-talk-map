import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '10px 16px 12px', overscrollBehavior: 'contain' }}`
if (!t.includes(before)) throw new Error('inline style not found')
t = t.replace(before, `style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '0 16px 8px', overscrollBehavior: 'contain' }}`)
fs.writeFileSync(f, t, 'utf8')
console.log('outer list inline padding cleared (10px top was inline, so CSS never applied)')
