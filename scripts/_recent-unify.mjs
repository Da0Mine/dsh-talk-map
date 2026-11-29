import fs from 'node:fs'

// ---------- MapCanvas：传入与外侧完全相同的会话集合与谓词 ----------
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `    limit: MAX_RECENT_TASKS,
    promoted: promotedRecent,`,
    `    limit: MAX_RECENT_TASKS,
    promoted: promotedRecent,
    // Same inputs as the sidebar queue: the finished sessions of the loaded list, minus the ones
    // the queue already shows. This is what makes the two lists identical instead of merely similar.
    sessionIds: sessions.ids,
    isHidden: sessionId => {
      const summary = sessions.byId[sessionId]
      if (summary === undefined) return false
      if (summary.origin === 'subagent') return true
      if (summary.blank === true) return true
      return archivedSessionIds.has(sessionId)
    },`,
  )
  t = t.replace(
    `  }), [visibleCards, sessions, statusEntries, renamedTitles, previews, finishHistory, readMarks, promotedRecent])`,
    `  }), [visibleCards, sessions, statusEntries, renamedTitles, previews, finishHistory, readMarks, promotedRecent, archivedSessionIds])`,
  )
  // 合成条目点开：cardId 不在板上时按 sessionId 处理
  t = t.replace(
    `      const card = visibleCards[cardId]
      if (card !== undefined) openSession(card.sessionId)`,
    `      const card = visibleCards[cardId]
      // Synthetic recent entries carry the session id as their card id.
      openSession(card !== undefined ? card.sessionId : cardId)`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: 传入合成集合')
}

// ---------- SidebarQueue：删掉自己的合成逻辑，改用共享参数 ----------
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `    // Cards are created by the map's auto-sync, so a session that finished while the map was
    // closed has no card yet — which is why it vanished from this queue until the map was opened.
    // Synthesize an entry straight from the finish history: clicking it opens the session anyway.
    const onBoard = new Set(boardCards.map(card => card.sessionId))
    const synthetic = [...finishHistory.keys()]
      .filter(sessionId => !onBoard.has(sessionId))
      // Only real sessions of the loaded list: subagent runs (dsh-mnemon spawns a lot of them,
      // e.g. "Mnemon · Idle review") and sessions from other workspaces have no business in a
      // user-facing queue — they were showing up as unexplained cards.
      .filter(sessionId => {
        const summary = sessions.byId[sessionId]
        // A missing summary is normal right after a restart (the list only holds the current
        // workspace): requiring it dropped most of the history and the list looked truncated.
        if (summary !== undefined) {
          if (summary.origin === 'subagent') return false
          if (summary.blank === true) return false
        }
        if (archivedSessionIds.has(sessionId)) return false
        return true
      })
      .map(sessionId => ({ cardId: sessionId, sessionId }))
    return computeRecentTasks({
      cards: [...boardCards, ...synthetic],`,
    `    return computeRecentTasks({
      cards: boardCards,`,
  )
  // 补上共享参数
  t = t.replace(
    `      limit: MAX_RECENT_TASKS,
      promoted: activeSession === undefined`,
    `      limit: MAX_RECENT_TASKS,
      // Identical to the map rail's inputs.
      sessionIds: sessions.ids,
      isHidden: sessionId => {
        const summary = sessions.byId[sessionId]
        if (summary === undefined) return false
        if (summary.origin === 'subagent') return true
        if (summary.blank === true) return true
        return archivedSessionIds.has(sessionId)
      },
      promoted: activeSession === undefined`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 用共享合成')
}
