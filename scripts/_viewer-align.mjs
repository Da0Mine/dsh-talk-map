import fs from 'node:fs'

// 内侧：置顶判定必须与"瞄准镜"完全同源
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const viewingSessionId = sessions.current ?? mainViewSessionId ?? currentSessionId() ?? lastOpenedSession()`,
    `  // MUST be the same expression as the reticle below (currentSessionId() ?? mainViewSessionId):
  // that signal demonstrably works — the corner brackets show up on the right card — while
  // sessions.current turned out to be unreliable here and promoted the wrong session.
  const viewingSessionId = currentSessionId() ?? mainViewSessionId ?? sessions.current ?? lastOpenedSession()`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: 置顶判定与瞄准镜同源')
}

// 外侧：同一顺序
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const activeSession = useMemo(() => {
    // The Host's own answer first, then the two weaker signals.
    if (sessions.current !== undefined) return sessions.current
    for (const [sessionId, summary] of Object.entries(sessions.byId)) {
      if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
    }
    return currentSessionId() ?? lastOpenedSession()
  }, [sessions])`,
    `  const activeSession = useMemo(() => {
    // Same order as the map rail's reticle: currentSessionId() first, main view second.
    const direct = currentSessionId()
    if (direct !== undefined) return direct
    for (const [sessionId, summary] of Object.entries(sessions.byId)) {
      if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
    }
    return sessions.current ?? lastOpenedSession()
  }, [sessions])`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 同序')
}
