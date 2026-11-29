import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const keyAt = lines.findIndex(line => line.includes("key={'recent-' + row.sessionId}"))
if (keyAt < 0) throw new Error('key line missing')
const indent = (lines[keyAt].match(/^\s*/) ?? [''])[0]
const need = ['recentDrag.register(row.sessionId', 'recentDrag.begin(event, row.sessionId)']
const window = lines.slice(keyAt, keyAt + 6).join('\n')
if (!need.every(token => window.includes(token))) {
  // 清掉可能存在的空行，再插入两行绑定
  while ((lines[keyAt + 1] ?? '').trim() === '') lines.splice(keyAt + 1, 1)
  lines.splice(keyAt + 1, 0,
    `${indent}ref={element => { recentDrag.register(row.sessionId, element) }}`,
    `${indent}onPointerDown={event => { recentDrag.begin(event, row.sessionId) }}`,
  )
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('外侧：已插入绑定')
}
