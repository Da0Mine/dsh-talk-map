import fs from 'node:fs'

// 1) rail-menu：接受 unread 标记（由渲染出的灯决定，避免与存储状态错位）
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('unread?: boolean')) {
    t = t.replace(
      `  x: number
  y: number`,
      `  x: number
  y: number
  /** The row this menu was opened on currently shows the 待查看 lamp. */
  unread?: boolean`,
    )
    t = t.replace(
      `  const unreadNow = useSyncExternalStore(
    sessionActivity.subscribe,
    () => sessionActivity.isFinished(props.target.sessionId),
  )`,
      `  const unreadNow = props.target.unread === true`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('rail-menu: 以 target.unread 为准')
  }
}

// 2) 传 unread
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `                setMenu({ sessionId: row.sessionId, title: row.title, pinned: isPinnedSession(localPinSet, row.sessionId), x: event.clientX, y: event.clientY })`,
    `                setMenu({ sessionId: row.sessionId, title: row.title, pinned: isPinnedSession(localPinSet, row.sessionId), unread: row.lamp === 'done', x: event.clientX, y: event.clientY })`,
  )
  t = t.replaceAll(
    `                  sessionId: row.sessionId,
                  title: row.title,
                  pinned: isPinnedSession(localPinSet, row.sessionId) || pinnedSessions.has(row.sessionId),`,
    `                  sessionId: row.sessionId,
                  title: row.title,
                  pinned: isPinnedSession(localPinSet, row.sessionId) || pinnedSessions.has(row.sessionId),
                  unread: row.lamp === 'done',`,
  )
  t = t.replaceAll(
    `                      sessionId: row.sessionId,
                      title: row.title,
                      pinned: isPinnedSession(localPinSet, row.sessionId) || pinnedSessions.has(row.sessionId),`,
    `                      sessionId: row.sessionId,
                      title: row.title,
                      pinned: isPinnedSession(localPinSet, row.sessionId) || pinnedSessions.has(row.sessionId),
                      unread: row.lamp === 'done',`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: unread 传入')
}

{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `          pinned: isPinnedSession(localPinSet, entry.sessionId) || props.pinned?.has(entry.sessionId) === true,`,
    `          pinned: isPinnedSession(localPinSet, entry.sessionId) || props.pinned?.has(entry.sessionId) === true,
          unread: entry.lamp === 'done',`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail: unread 传入')
}
