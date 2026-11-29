import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes('queueDebugLine')) {
  t = t.replace(
    `  const rowsWithViewing = useMemo(() => {`,
    `  /** TEMPORARY: one-line state readout so the actual behaviour can be reported instead of guessed. */
  const queueDebugLine = useMemo(() => {
    const viewing = activeSession
    const inRows = viewing !== undefined && rows.some(row => row.sessionId === viewing)
    const rowIndex = viewing === undefined ? -1 : rows.findIndex(row => row.sessionId === viewing)
    const inRecent = viewing !== undefined && recentRows.some(row => row.sessionId === viewing)
    const recentIndex = viewing === undefined ? -1 : recentRows.findIndex(row => row.sessionId === viewing)
    return \`view:\${viewing === undefined ? 'none' : viewing.slice(0, 8)} rows:\${inRows ? rowIndex : '-'} recent:\${inRecent ? recentIndex : '-'} n:\${rows.length}/\${recentRows.length}\`
  }, [activeSession, rows, recentRows])

  const rowsWithViewing = useMemo(() => {`,
  )
  t = t.replace(
    `        <span className={styles['sidebarQueueCount']}>{atRecent ? unpinnedRecentRows.length : rows.length}</span>
      </div>`,
    `        <span className={styles['sidebarQueueCount']}>{atRecent ? unpinnedRecentRows.length : rows.length}</span>
      </div>
      <div style={{ fontSize: 9, opacity: 0.55, padding: '0 6px 2px', fontFamily: 'monospace' }}>{queueDebugLine}</div>`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('外侧：临时状态行')
}
