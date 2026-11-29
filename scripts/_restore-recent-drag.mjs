import fs from 'node:fs'

// StatusRail：恢复最近区拖拽（写共享顺序，会话 id 语汇）
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const recentDrag = useReorder(recentRenderedIds, setRecentOrder)`,
    `  const recentDrag = useReorder(recentRenderedIds, next => { writeSharedOrder(next) })`,
  )
  // 重新绑定 ref 与 pointerdown
  t = t.replace(
    `                  <div
                    key={entry.cardId}
                    className={styles['statusRailSlot']}`,
    `                  <div
                    key={entry.cardId}
                    ref={element => { recentDrag.register(entry.cardId, element) }}
                    onPointerDown={event => { recentDrag.begin(event, entry.cardId) }}
                    className={styles['statusRailSlot']}`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail: 最近区拖拽恢复')
}

// SidebarQueue：同样
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const recentDrag = useReorder(recentRenderedIds, setRecentOrder)`,
    `  const recentDrag = useReorder(recentRenderedIds, next => {
    sharedOrder.set(next.map(cardId => recentRows.find(row => row.cardId === cardId)?.sessionId ?? cardId))
  })`,
  )
  t = t.replace(
    `                <div
                  key={'recent-' + row.sessionId}
                  className={\`\${styles['card']} \${styles['statusRailCard']} \${styles['sidebarQueueCard']}\`}`,
    `                <div
                  key={'recent-' + row.sessionId}
                  ref={element => { recentDrag.register(row.sessionId, element) }}
                  onPointerDown={event => { recentDrag.begin(event, row.sessionId) }}
                  className={\`\${styles['card']} \${styles['statusRailCard']} \${styles['sidebarQueueCard']}\`}`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 最近区拖拽恢复')
}
