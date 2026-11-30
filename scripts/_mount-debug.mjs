import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)

// 在返回的根 div 之后追加调试面板
const closeAt = lines.findIndex((line, index) => index > 700 && line.trim() === '</div>' && (lines[index + 1] ?? '').trim() === '  )')
if (closeAt < 0) throw new Error('root close not found')
if (!lines.slice(closeAt - 3, closeAt + 6).join('\n').includes('DebugPanel')) {
  lines.splice(closeAt + 1, 0,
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
  console.log('面板已挂载')
}
