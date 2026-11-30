import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 组件最后是：
//       </div>
//     </div>
//   )
// }
// 在最后一个 `    </div>` 之后插入面板
let insertAt = -1
for (let i = lines.length - 1; i > 600; i -= 1) {
  if (lines[i].trim() === '</div>' && lines[i].startsWith('    ') && (lines[i + 1] ?? '').trim() === ')') {
    insertAt = i
    break
  }
}
if (insertAt < 0) throw new Error('anchor not found, tail: ' + JSON.stringify(lines.slice(-8)))
if (lines.slice(insertAt - 6, insertAt + 4).join('\n').includes('DebugPanel')) {
  console.log('已挂载，跳过')
} else {
  lines.splice(insertAt + 1, 0,
    '      {debugOpen',
    '        ? (',
    '            <DebugPanel',
    '              viewing={activeSession}',
    '              rows={rows.map(row => ({ sessionId: row.sessionId, ...(row.lamp !== undefined ? { lamp: row.lamp } : {}) }))}',
    '              recent={recentRows.map(row => ({ sessionId: row.sessionId, ...(row.lamp !== undefined ? { lamp: row.lamp } : {}) }))}',
    '            />',
    '          )',
    '        : null}',
  )
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('面板已挂载（行', insertAt + 2, '）')
}
