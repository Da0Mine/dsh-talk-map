import fs from 'node:fs'

// 1) session-activity：暴露"手动标为已读"的覆盖集合
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('forcedReadSnapshot')) {
    t = t.replace(
      `let manualSnapshot: ReadonlySet<string> = new Set()`,
      `let manualSnapshot: ReadonlySet<string> = new Set()
let forcedReadSnapshot: ReadonlySet<string> = new Set()`,
    )
    t = t.replace(
      `  manualSnapshot = new Set(manualUnread)`,
      `  manualSnapshot = new Set(manualUnread)
  forcedReadSnapshot = new Set(readOverride)`,
    )
    t = t.replace(
      `  /** Subscribable view of the hand-made marks (the rails pass it to lampOf). */`,
      `  /** Ids the user explicitly marked read: the rails must not show a lamp for them. */
  forcedReadSnapshot(): ReadonlySet<string> {
    return forcedReadSnapshot
  },
  /** Subscribable view of the hand-made marks (the rails pass it to lampOf). */`,
    )
    // acknowledge 必须 publish（即使没有 finished 可删）
    t = t.replace(
      `    const removedFinished = finished.delete(sessionId)`,
      `    const hadOverride = !readOverride.has(sessionId)
    readOverride.add(sessionId)
    const removedFinished = finished.delete(sessionId)`,
    )
    t = t.replace(
      `    if (removedFinished || removedInterrupted) {`,
      `    if (removedFinished || removedInterrupted || hadOverride) {`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('session-activity: forcedRead 快照')
  }
}

// 2) lampOf：强制已读 → 无灯
{
  const f = 'src/client/recent-tasks.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  manual?: ReadonlySet<string>,
): CardGlow | undefined {`,
    `  manual?: ReadonlySet<string>,
  forcedRead?: ReadonlySet<string>,
): CardGlow | undefined {`,
  )
  t = t.replace(
    `  // A mark the user made by hand outranks the "main view counts as read" rule`,
    `  // An explicit "mark as read" wins over whatever the Host still reports.
  if (forcedRead?.has(sessionId) === true) return undefined
  // A mark the user made by hand outranks the "main view counts as read" rule`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('lampOf: forcedRead')
}

// 3) 内侧 glowOf
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `    if (status?.completionUnread === true || finishedById.has(sessionId)) return 'done'`,
    `    if (forcedReadIds.has(sessionId)) return undefined
    if (status?.completionUnread === true || finishedById.has(sessionId)) return 'done'`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: glowOf forcedRead')
}

// 4) 外侧传参
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished, manualUnread)`,
    `      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished, manualUnread, forcedRead)`,
  )
  t = t.replace(
    `  const manualUnread = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.manualSnapshot())`,
    `  const manualUnread = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.manualSnapshot())
  const forcedRead = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.forcedReadSnapshot())`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: forcedRead')
}
