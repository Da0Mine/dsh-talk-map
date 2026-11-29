import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const keyAt = lines.findIndex(line => line.includes('key={entry.cardId}') && lines.slice(Math.max(0, line - 6), line + 6).join('\n').includes('statusRailSlot'))
if (keyAt < 0) throw new Error('inner recent row key missing')
const indent = (lines[keyAt].match(/^\s*/) ?? [''])[0]
if (!lines.slice(keyAt, keyAt + 4).join('\n').includes('recentDrag.register')) {
  lines.splice(keyAt + 1, 0, `${indent}ref={element => { recentDrag.register(entry.cardId, element) }}`)
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('内侧最近区：补 register')
}
