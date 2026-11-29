import fs from 'node:fs'

// 2) lampOf：手动标记优先于"主视图=已读"
{
  const f = 'src/client/recent-tasks.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  finished: ReadonlyMap<string, unknown>,
): CardGlow | undefined {`,
    `  finished: ReadonlyMap<string, unknown>,
  manual?: ReadonlySet<string>,
): CardGlow | undefined {`,
  )
  t = t.replace(
    `  const isMain = (summary?.retainedBy?.mainView ?? 0) > 0`,
    `  // A mark the user made by hand outranks the "main view counts as read" rule — otherwise
  // marking the conversation you are looking at did nothing at all.
  if (manual?.has(sessionId) === true) return 'done'
  const isMain = (summary?.retainedBy?.mainView ?? 0) > 0`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('lampOf: manual 优先')
}

// 3) 调用点补参数
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished)`,
    `      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished, manualUnread)`,
  )
  t = t.replace(
    `      if (lamp === 'done' && opened.has(sessionId)) continue`,
    `      if (lamp === 'done' && opened.has(sessionId) && manualUnread?.has(sessionId) !== true) continue`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: lampOf(manual)')
}
