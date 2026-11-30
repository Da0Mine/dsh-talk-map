import fs from 'node:fs'

// 真正的 lampOf 在这里（SidebarQueue.tsx），之前几版都改到了别处
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const old = [
    'function lampOf(',
    '  sessionId: string,',
    '  status: SessionStatusFact | undefined,',
    '  summary: SessionSummary | undefined,',
    '  alerts: ReadonlySet<string>,',
    '  finished: ReadonlyMap<string, unknown>,',
    '): CardGlow | undefined {',
    "  if (alerts.has(sessionId)) return 'error'",
    "  if (status?.pendingInteraction !== undefined) return 'waiting'",
    "  if (status?.running === true || summary?.running === true) return 'running'",
    '  // A session that is currently the main view has been read — the Host reconciles this',
    '  // asynchronously, so honour the same rule here instead of keeping a stale lamp.',
    '  const isMain = (summary?.retainedBy?.mainView ?? 0) > 0',
    "  if (!isMain && (status?.completionUnread === true || finished.has(sessionId))) return 'done'",
    '  return undefined',
    '}',
  ].join('\n')
  const fresh = [
    'function lampOf(',
    '  sessionId: string,',
    '  status: SessionStatusFact | undefined,',
    '  summary: SessionSummary | undefined,',
    '  alerts: ReadonlySet<string>,',
    '  finished: ReadonlyMap<string, unknown>,',
    '  /** Marks the user made from the menu: they outrank the "main view counts as read" rule. */',
    '  manual?: ReadonlySet<string>,',
    '  /** Ids the user explicitly marked read: never show a lamp for them. */',
    '  forcedRead?: ReadonlySet<string>,',
    '): CardGlow | undefined {',
    "  if (alerts.has(sessionId)) return 'error'",
    "  if (status?.pendingInteraction !== undefined) return 'waiting'",
    "  if (status?.running === true || summary?.running === true) return 'running'",
    '  if (forcedRead?.has(sessionId) === true) return undefined',
    "  if (manual?.has(sessionId) === true) return 'done'",
    '  // A session that is currently the main view has been read — the Host reconciles this',
    '  // asynchronously, so honour the same rule here instead of keeping a stale lamp.',
    '  const isMain = (summary?.retainedBy?.mainView ?? 0) > 0',
    "  if (!isMain && (status?.completionUnread === true || finished.has(sessionId))) return 'done'",
    '  return undefined',
    '}',
  ].join('\n')
  if (!t.includes(old)) throw new Error('lampOf body mismatch')
  t = t.replace(old, fresh)
  fs.writeFileSync(f, t, 'utf8')
  console.log('lampOf 已支持 manual / forcedRead')
}

// recent-tasks.ts 里那份同名函数若是死代码就删掉，避免以后又改错地方
{
  const f = 'src/client/recent-tasks.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (t.includes('function lampOf(')) {
    const start = t.indexOf('function lampOf(')
    const end = t.indexOf('\n}\n', start) + 3
    t = t.slice(0, start) + t.slice(end)
    fs.writeFileSync(f, t, 'utf8')
    console.log('recent-tasks.ts 里的死 lampOf 已删')
  } else {
    console.log('recent-tasks.ts 无 lampOf（之前的编辑落在别处）')
  }
}
