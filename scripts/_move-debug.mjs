import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 摘掉错位的面板块
const start = lines.findIndex(line => line.trim() === '{debugOpen')
if (start < 0) throw new Error('panel block missing')
let end = start
for (let i = start; i < lines.length; i += 1) {
  if (lines[i].trim() === ': null}') { end = i; break }
}
const block = lines.slice(start, end + 1)
lines.splice(start, end - start + 1)

// 重新插到 return 的根 div 里（`    </div>` 之前）
let rootClose = -1
for (let i = lines.length - 1; i > 600; i -= 1) {
  if (lines[i].trim() === '</div>' && lines[i].startsWith('    ') && (lines[i + 1] ?? '').trim() === ')') { rootClose = i; break }
}
if (rootClose < 0) throw new Error('root close missing')
lines.splice(rootClose, 0, ...block)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('面板块已移到根 div 内（行', rootClose + 1, '）')
