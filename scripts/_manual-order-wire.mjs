import fs from 'node:fs'

// 内侧：把共享顺序传进最近区；最近区恢复拖拽并写回共享顺序
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `    promoted: promotedRecent,`,
    `    promoted: promotedRecent,
    manualOrder: [...order],`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail: manualOrder')
}

// 外侧：同样传 manualOrder；并把观看者优先取"本插件最近打开的会话"
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `      promoted: activeSession === undefined`,
    `      manualOrder: [...queueOrder],
      promoted: activeSession === undefined`,
  )
  t = t.replace(
    `    const resolve = (): string | undefined => {
      const direct = currentSessionId()
      if (direct !== undefined) return direct
      for (const [sessionId, summary] of Object.entries(sessionsRef.current.byId)) {
        if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
      }
      return lastOpenedSession()
    }`,
    `    const resolve = (): string | undefined => {
      // Outside the map the Host's \`current\` is often stale; the session we last opened from the
      // UI is the reliable signal here, with the other two as fallbacks.
      const opened = lastOpenedSession()
      if (opened !== undefined) return opened
      const direct = currentSessionId()
      if (direct !== undefined) return direct
      for (const [sessionId, summary] of Object.entries(sessionsRef.current.byId)) {
        if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
      }
      return undefined
    }`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: manualOrder + 观看者优先本地记录')
}
