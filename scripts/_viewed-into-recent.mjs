import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// ---- 1) revert 0.8.107's membership additions ----
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  const start = t.indexOf(`    // Viewed conversations stay listed: once read, the lamp is cleared`)
  const end = t.indexOf(`    // Priority first, then the user's drag position inside that priority`)
  if (start < 0 || end < 0) throw new Error('SidebarQueue viewed loop not found')
  t = t.slice(0, start) + t.slice(end)
  t = t.replace(`, queueOrder, pinnedSessions, localPinSet, viewedOrder])`, `, queueOrder, pinnedSessions, localPinSet])`)
  write(f, t)
}
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  const start = t.indexOf(`    // Viewed conversations stay in the rail after their lamp clears, same rule as the sidebar queue.`)
  const end = t.indexOf(`    return rows
  }, [visibleCards, sessions, renamedTitles, previews, draftTexts, pinnedSessions, statusById, alertById, finishedById, viewedOrder])`)
  if (start < 0 || end < 0) throw new Error('MapCanvas viewed loop not found')
  t = t.slice(0, start) + t.slice(end)
  t = t.replace(`finishedById, viewedOrder])`, `finishedById])`)
  write(f, t)
}

// ---- 2) computeRecentTasks: accept a list of promoted entries (viewed, not only the active one) ----
{
  const f = 'src/client/recent-tasks.ts'
  let t = read(f)
  if (!t.includes('promotedList?: readonly RecentTaskEntry[]')) {
    t = t.replace(`  promoted?: RecentTaskEntry | undefined`, `  promoted?: RecentTaskEntry | undefined
  /** More conversations to float to the top (viewed stack): only ones the queue above does not list. */
  promotedList?: readonly RecentTaskEntry[] | undefined`)
  }
  const oldFinal = `  const promoted = input.promoted
  const kept = promoted === undefined || input.listed.has(promoted.sessionId)
    ? rows
    : [promoted, ...rows.filter(row => row.sessionId !== promoted.sessionId)]
  return kept.slice(0, input.limit)`
  if (!t.includes(oldFinal)) throw new Error('computeRecentTasks tail not found')
  t = t.replace(oldFinal, `  // Viewed conversations float to the top of the strip — the active one plus the viewing stack —
  // unless the queue above already lists them (then they belong there). Previously only the
  // active session was floated, so switching to another conversation dropped the old card out of
  // the sidebar entirely when it had no finished history to sit in the strip by itself.
  const promotedAll = [
    ...(input.promotedList ?? []),
    ...(input.promoted === undefined ? [] : [input.promoted]),
  ]
  const prefix: RecentTaskEntry[] = []
  const floated = new Set<string>()
  for (const entry of promotedAll) {
    if (input.listed.has(entry.sessionId)) continue
    if (floated.has(entry.sessionId)) continue
    floated.add(entry.sessionId)
    prefix.push(entry)
  }
  const kept = prefix.length === 0
    ? rows
    : [...prefix, ...rows.filter(row => !floated.has(row.sessionId))]
  return kept.slice(0, input.limit)`)
  write(f, t)
}

// ---- 3) SidebarQueue: pass the viewed stack as promotedList ----
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  const anchor = `    promoted: activeSession === undefined
      ? undefined
      : {`
  if (!t.includes(anchor)) throw new Error('SidebarQueue promoted block not found')
  if (!t.includes('promotedList:')) {
    t = t.replace(anchor, `    promotedList: viewedOrder
      .filter(sessionId => sessionId !== activeSession && !rows.some(row => row.sessionId === sessionId))
      .map(sessionId => {
        const pair = Object.entries(canvasState.cards).find(([, card]) => card.sessionId === sessionId)
        const summary = sessions.byId[sessionId]
        return {
          cardId: pair?.[0] ?? sessionId,
          sessionId,
          title: summary?.displayTitle ?? pair?.[1].title ?? sessionId,
          stamp: summary?.updatedAt ?? 0,
          ...(summary?.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),
          ...(previews[sessionId] !== undefined ? { preview: previews[sessionId] } : {}),
        }
      }),
` + anchor)
  }
  write(f, t)
}

// ---- 4) MapCanvas: same for the map rail's recent strip ----
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  const anchor = `    promoted: promotedRecent,`
  if (!t.includes(anchor)) throw new Error('MapCanvas recentEntries promoted anchor not found')
  if (!t.includes('promotedList:')) {
    t = t.replace(anchor, `    promotedList: viewedOrder
      .filter(sessionId => !statusEntries.some(entry => entry.sessionId === sessionId))
      .map(sessionId => {
        const pair = Object.entries(visibleCards).find(([, card]) => card.sessionId === sessionId)
        const summary = sessions.byId[sessionId]
        return {
          cardId: pair?.[0] ?? sessionId,
          sessionId,
          title: renamedTitles[sessionId] ?? summary?.displayTitle ?? pair?.[1]?.title ?? t('card.loadingTitle'),
          stamp: summary?.updatedAt ?? 0,
          ...(summary?.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),
          ...(previews[sessionId] !== undefined ? { preview: previews[sessionId] } : {}),
        }
      }),
` + anchor)
  }
  write(f, t)
}
