import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const keyAt = lines.findIndex(line => line.includes("key={'recent-' + row.sessionId}"))
if (keyAt < 0) throw new Error('recent row key missing')
const indent = (lines[keyAt].match(/^\s*/) ?? [''])[0]
const has = lines.slice(keyAt, keyAt + 4).join('\n')
if (!has.includes('recentDrag.begin')) {
  lines.splice(keyAt + 1, 0,
    `${indent}ref={element => { recentDrag.register(row.sessionId, element) }}`,
    `${indent}onPointerDown={event => { recentDrag.begin(event, row.sessionId) }}`,
  )
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('外侧最近区：恢复拖拽绑定')
}
