import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// ---- SidebarQueue: viewed conversations remain listed (membership, not just order) ----
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  const anchor = `    // Priority first, then the user's drag position inside that priority — the same rule the map
    // rail uses. Letting the manual order win outright made a card that just started running keep
    // its old slot, i.e. sink below drafts until something forced a re-sort.
    return sortQueueRows(out)`
  if (!t.includes(anchor)) throw new Error('SidebarQueue sort anchor not found')
  t = t.replace(anchor, `    // Viewed conversations stay listed: once read, the lamp is cleared and the card used to drop
    // out of the queue (then the sidebar entirely unless it happened to be in the recent history).
    // The viewing stack (viewOrder) keeps them at the front as long as they are viewed.
    for (const sessionId of viewedOrder) {
      if (out.some(row => row.sessionId === sessionId)) continue
      const summary = sessions.byId[sessionId]
      if (summary === undefined) continue
      if (summary.blank === true) continue
      if (summary.origin === 'subagent') continue
      if (archivedSessionIds.has(sessionId)) continue
      out.push({
        cardId: cardBySession.get(sessionId) ?? sessionId,
        sessionId,
        title: summary.displayTitle ?? sessionId,
        ...(summary.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),
      })
    }

` + anchor)
  // add viewedOrder to the rows memo deps
  const deps = `  }, [canvasState.cards, sessions, statusById, alerts, finished, manualUnread, forcedRead, drafts, opened, archivedSessionIds, queueOrder, pinnedSessi`
  const idx = t.indexOf(deps)
  if (idx < 0) throw new Error('rows memo deps not found')
  const close = t.indexOf(']', idx)
  t = t.slice(0, close) + ', viewedOrder' + t.slice(close)
  write(f, t)
}

// ---- MapCanvas: same membership rule for the map rail entries ----
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  if (!t.includes('const viewedOrder = useSyncExternalStore(viewOrder.subscribe')) {
    t = t.replace(`  useSyncExternalStore(viewOrder.subscribe, viewOrder.get)`, `  const viewedOrder = useSyncExternalStore(viewOrder.subscribe, viewOrder.get) as string[]`)
  }
  const anchor = `    return rows
  }, [visibleCards, sessions, renamedTitles, previews, draftTexts, pinnedSessions, statusById, alertById, finishedById])`
  if (!t.includes(anchor)) throw new Error('MapCanvas statusEntries return not found')
  t = t.replace(anchor, `    // Viewed conversations stay in the rail after their lamp clears, same rule as the sidebar queue.
    for (const sessionId of viewedOrder) {
      if (rows.some(row => row.sessionId === sessionId)) continue
      const pair = Object.entries(visibleCards).find(([, card]) => card.sessionId === sessionId)
      if (pair === undefined) continue
      const [cardId, card] = pair
      const summary = sessions.byId[sessionId]
      rows.push({
        cardId,
        sessionId,
        title: renamedTitles[sessionId] ?? summary?.displayTitle ?? card.title ?? t('card.loadingTitle'),
        stamp: summary?.updatedAt ?? 0,
        ...(summary?.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),
        ...(previews[sessionId] !== undefined ? { preview: previews[sessionId] } : {}),
      })
    }
` + anchor.replace('finishedById])', 'finishedById, viewedOrder])'))
  write(f, t)
}
