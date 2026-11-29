import fs from 'node:fs'

// ---------- MapCanvas ----------
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')

  t = t.replace(
    `  const recentEntries = useMemo<StatusRailEntry[]>(() => computeRecentTasks({`,
    `  /** The conversation on screen right now: it is pinned to the top of the strip while viewed. */
  const viewingSessionId = currentSessionId() ?? mainViewSessionId
  const promotedRecent = useMemo<StatusRailEntry | undefined>(() => {
    if (viewingSessionId === undefined) return undefined
    const pair = Object.entries(visibleCards).find(([, card]) => card.sessionId === viewingSessionId)
    const card = pair?.[1]
    const title = renamedTitles[viewingSessionId]
      ?? sessions.byId[viewingSessionId]?.displayTitle
      ?? card?.title
      ?? t('card.loadingTitle')
    return {
      cardId: pair?.[0] ?? viewingSessionId,
      sessionId: viewingSessionId,
      title,
      stamp: sessions.byId[viewingSessionId]?.updatedAt ?? 0,
      ...(sessions.byId[viewingSessionId]?.updatedAt !== undefined
        ? { updatedAt: sessions.byId[viewingSessionId]!.updatedAt }
        : {}),
      ...(previews[viewingSessionId] !== undefined ? { preview: previews[viewingSessionId] } : {}),
    }
  }, [viewingSessionId, visibleCards, renamedTitles, sessions, previews])

  const recentEntries = useMemo<StatusRailEntry[]>(() => computeRecentTasks({`,
  )
  t = t.replace(
    `    limit: MAX_RECENT_TASKS,
  }), [visibleCards, sessions, statusEntries, renamedTitles, previews, finishHistory, readMarks])`,
    `    limit: MAX_RECENT_TASKS,
    promoted: promotedRecent,
  }), [visibleCards, sessions, statusEntries, renamedTitles, previews, finishHistory, readMarks, promotedRecent])`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: promoted 传入')
}

// ---------- SidebarQueue ----------
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  // 把 activeSession 提到 recentRows 之前（原在第 312 行，会造成 TDZ）
  t = t.replace(`  const activeSession = currentSessionId()\n`, '')
  t = t.replace(
    `  // Same computation as the map rail — one source, so the two lists cannot disagree.`,
    `  const activeSession = currentSessionId()\n  // Same computation as the map rail — one source, so the two lists cannot disagree.`,
  )
  // 传入 promoted
  t = t.replace(
    `      limit: MAX_RECENT_TASKS,
    }).map(entry => ({ sessionId: entry.sessionId`,
    `      limit: MAX_RECENT_TASKS,
      promoted: activeSession === undefined
        ? undefined
        : {
            cardId: Object.entries(canvasState.cards).find(([, card]) => card.sessionId === activeSession)?.[0] ?? activeSession,
            sessionId: activeSession,
            title: sessions.byId[activeSession]?.displayTitle
              ?? Object.values(canvasState.cards).find(card => card.sessionId === activeSession)?.title
              ?? activeSession,
            stamp: sessions.byId[activeSession]?.updatedAt ?? 0,
            ...(sessions.byId[activeSession]?.updatedAt !== undefined ? { updatedAt: sessions.byId[activeSession]!.updatedAt } : {}),
          },
    }).map(entry => ({ sessionId: entry.sessionId`,
  )
  t = t.replace(
    `  }, [canvasState.cards, rows, sessions, finishHistory, readMarks, previews, archivedSessionIds])`,
    `  }, [canvasState.cards, rows, sessions, finishHistory, readMarks, previews, archivedSessionIds, activeSession])`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: promoted 传入')
}
