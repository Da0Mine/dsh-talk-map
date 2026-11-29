import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')
// 去掉 memo（放在 rows/recentRows 之前会 TDZ），改成渲染时内联计算
const start = t.indexOf('  /** TEMPORARY: one-line state readout')
const end = t.indexOf('  const rowsWithViewing = useMemo(() => {', start)
if (start < 0 || end < 0) throw new Error('debug memo not found')
t = t.slice(0, start) + t.slice(end)
t = t.replace(
  `      <div style={{ fontSize: 9, opacity: 0.55, padding: '0 6px 2px', fontFamily: 'monospace' }}>{queueDebugLine}</div>`,
  `      <div style={{ fontSize: 9, opacity: 0.55, padding: '0 6px 2px', fontFamily: 'monospace' }}>
        {(() => {
          const viewing = activeSession
          const rowIndex = viewing === undefined ? -1 : rows.findIndex(row => row.sessionId === viewing)
          const recentIndex = viewing === undefined ? -1 : recentRows.findIndex(row => row.sessionId === viewing)
          return \`view:\${viewing === undefined ? 'none' : viewing.slice(0, 8)} rows:\${rowIndex} recent:\${recentIndex} n:\${rows.length}/\${recentRows.length}\`
        })()}
      </div>`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('改成内联诊断')
