import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// 1) MapCanvas: the rail's promoted viewed entries must exist as sessions (they were the stuck
//    "会话加载中…" card: viewOrder keeps ids of sessions that no longer exist).
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  const before = `    promotedList: viewedOrder
      .filter(sessionId => !statusEntries.some(entry => entry.sessionId === sessionId))`
  if (!t.includes(before)) throw new Error('MapCanvas promotedList anchor not found')
  t = t.replace(before, `    promotedList: viewedOrder
      .filter(sessionId => {
        if (statusEntries.some(entry => entry.sessionId === sessionId)) return false
        // A viewed id whose Session is gone (deleted, or a stale viewOrder entry) has no title to
        // show: it used to stay in the strip as a forever-"会话加载中…" card.
        const summary = sessions.byId[sessionId]
        if (summary === undefined) return false
        if (summary.origin === 'subagent' || summary.blank === true) return false
        return !archivedSessionIds.has(sessionId)
      })`)
  write(f, t)
}

// 2) StatusRail: measure FLIP tops in scroll-content coordinates. getBoundingClientRect().top
//    changes with the panel scroll, so a reorder that happened after scrolling produced a delta
//    equal to the scroll distance and slid the cards out of view for two frames (the brief
//    "card gone, gap stays" flicker while scrolling the queue).
{
  const f = 'src/client/StatusRail.tsx'
  let t = read(f)
  const before = `    for (const [cardId, element] of slotsRef.current) {
      const top = element.getBoundingClientRect().top
      next.set(cardId, top)
      const before = prevTops.current.get(cardId)
      if (before === undefined || Math.abs(before - top) < 1) continue
      deltas[cardId] = before - top
    }`
  if (!t.includes(before)) throw new Error('StatusRail FLIP anchor not found')
  t = t.replace(before, `    const scrollTop = panelRef.current?.scrollTop ?? 0
    for (const [cardId, element] of slotsRef.current) {
      // Content coordinates: a scroll must not read as a reorder delta.
      const top = element.getBoundingClientRect().top + scrollTop
      next.set(cardId, top)
      const before = prevTops.current.get(cardId)
      if (before === undefined || Math.abs(before - top) < 1) continue
      deltas[cardId] = before - top
    }`)
  write(f, t)
}
