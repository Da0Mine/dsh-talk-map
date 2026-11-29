import fs from 'node:fs'

// MapCanvas：主视图保留优先（currentSessionId 只在"从对话进入地图"时有值）
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const viewingSessionId = currentSessionId() ?? mainViewSessionId`,
    `  // "The conversation being viewed" is the one the shell keeps in the main view; currentSessionId()
  // is only set when the map was opened from a conversation, so it is the fallback.
  const viewingSessionId = mainViewSessionId ?? currentSessionId()`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: 视角改为 mainView 优先')
}

// SidebarQueue：同样
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const activeSession = currentSessionId()`,
    `  // Same rule as the map rail: main-view retention first, currentSessionId() as the fallback.
  const activeSession = useMemo(() => {
    for (const [sessionId, summary] of Object.entries(sessions.byId)) {
      if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
    }
    return currentSessionId()
  }, [sessions])`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 视角改为 mainView 优先')
}
