import fs from 'node:fs'

// 内侧：补 register(ref)
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const anchor = `                    <div
                      key={entry.cardId}
                        className={styles['statusRailSlot']}`
  const fixed = `                    <div
                      key={entry.cardId}
                      ref={element => { recentDrag.register(entry.cardId, element) }}
                        className={styles['statusRailSlot']}`
  if (!t.includes(anchor)) throw new Error('inner recent row anchor missing')
  t = t.replace(anchor, fixed)
  fs.writeFileSync(f, t, 'utf8')
  console.log('内侧：补 register')
}

// 外侧：补 ref + pointerdown（原来两处都缺，所以完全拖不动）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const anchor = `                <div
                  key={'recent-' + row.sessionId}

                  className={\`\${styles['card']} \${styles['statusRailCard']} \${styles['sidebarQueueCard']}\`}`
  const fixed = `                <div
                  key={'recent-' + row.sessionId}
                  ref={element => { recentDrag.register(row.sessionId, element) }}
                  onPointerDown={event => { recentDrag.begin(event, row.sessionId) }}
                  className={\`\${styles['card']} \${styles['statusRailCard']} \${styles['sidebarQueueCard']}\`}`
  if (!t.includes(anchor)) throw new Error('outer recent row anchor missing')
  t = t.replace(anchor, fixed)
  fs.writeFileSync(f, t, 'utf8')
  console.log('外侧：补 ref + pointerdown')
}
