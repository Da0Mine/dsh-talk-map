import fs from 'node:fs'

// 1) map-state：记住"最近一次由本插件打开的会话"
{
  const f = 'src/client/map-state.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('lastOpenedSession')) {
    t += `
/**
 * The last conversation this plugin opened. The Host reports the current session as
 * \`sessions.current\`, but not every build/path fills it — this keeps the "you are viewing X"
 * behaviour working after you open something from the rail or the queue.
 */
let lastOpened: string | undefined

export function rememberOpenedSession(sessionId: string): void {
  lastOpened = sessionId
}

export function lastOpenedSession(): string | undefined {
  return lastOpened
}
`
    fs.writeFileSync(f, t, 'utf8')
    console.log('map-state: lastOpenedSession')
  }
}

// 2) MapCanvas：观看者判定加 sessions.current 与本插件记录
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const viewingSessionId = mainViewSessionId ?? currentSessionId()`,
    `  const viewingSessionId = sessions.current ?? mainViewSessionId ?? currentSessionId() ?? lastOpenedSession()`,
  )
  if (!t.includes('lastOpenedSession')) {
    t = t.replace(
      `import { claimBatchIntent, closeMapPanel, currentSessionId, getServices, mapUi, openSessionInUi, uiWorkspaceService } from './map-state.ts'`,
      `import { claimBatchIntent, closeMapPanel, currentSessionId, getServices, lastOpenedSession, mapUi, openSessionInUi, rememberOpenedSession, uiWorkspaceService } from './map-state.ts'`,
    )
  }
  // 打开会话时记录
  t = t.replace(
    `      const card = visibleCards[cardId]
      // Synthetic recent entries carry the session id as their card id.
      openSession(card !== undefined ? card.sessionId : cardId)`,
    `      const card = visibleCards[cardId]
      // Synthetic recent entries carry the session id as their card id.
      const sessionId = card !== undefined ? card.sessionId : cardId
      rememberOpenedSession(sessionId)
      openSession(sessionId)`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: 观看者判定')
}

// 3) 外侧栏：同样按 sessions.current 优先
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const activeSession = useMemo(() => {
    for (const [sessionId, summary] of Object.entries(sessions.byId)) {
      if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
    }
    return currentSessionId()
  }, [sessions])`,
    `  const activeSession = useMemo(() => {
    // The Host's own answer first, then the two weaker signals.
    if (sessions.current !== undefined) return sessions.current
    for (const [sessionId, summary] of Object.entries(sessions.byId)) {
      if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
    }
    return currentSessionId() ?? lastOpenedSession()
  }, [sessions])`,
  )
  if (!t.includes('lastOpenedSession')) {
    t = t.replace(
      `import { sessionActivity } from './session-activity.ts'`,
      `import { lastOpenedSession } from './map-state.ts'\nimport { sessionActivity } from './session-activity.ts'`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 观看者判定')
}
