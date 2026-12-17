import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `...(recentDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)', pointerEvents: 'none' as const } : {}),`
if (!t.includes(before)) throw new Error('recent drag style not found')
t = t.replace(before, `...(recentDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)' } : {}),`)
fs.writeFileSync(f, t, 'utf8')
console.log('recent 列表拖拽源的 pointer-events:none 已移除')
