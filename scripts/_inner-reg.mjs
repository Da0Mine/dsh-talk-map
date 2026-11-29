import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = 584 // 0-based index of line 585 `key={entry.cardId}` minus 1 → we insert after 585
const keyIndex = lines.findIndex((line, index) => index > 570 && index < 600 && line.trim() === 'key={entry.cardId}')
if (keyIndex < 0) throw new Error('key line not found')
lines.splice(keyIndex + 1, 0, `                      ref={element => { recentDrag.register(entry.cardId, element) }}`)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('内侧最近区 register 已插入（行', keyIndex + 2, '）')
