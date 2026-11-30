import fs from 'node:fs'

// 1) session-activity：加一个单调递增的 revision，订阅方用它强制刷新
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('let revision = 0')) {
    t = t.replace(
      'let lastPersistError: string | undefined',
      'let lastPersistError: string | undefined\n/** Bumped on every mutation so subscribers can re-read without relying on set identity. */\nlet revision = 0',
    )
    t = t.replace(
      '  for (const listener of listenerSet) listener()',
      '  revision += 1\n  for (const listener of listenerSet) listener()',
    )
    t = t.replace(
      `  /** Storage failure text for the debug panel (undefined when everything is fine). */`,
      `  /** Monotonic counter: subscribers read the sets directly after it changes. */
  revision(): number {
    return revision
  },
  /** Storage failure text for the debug panel (undefined when everything is fine). */`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('session-activity: revision')
  }
}

// 2) DebugPanel：改成订阅 revision 再直接读集合
{
  const f = 'src/client/DebugPanel.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const old = [
    '  const finished = useSyncExternalStore(sessionActivity.subscribe, sessionActivity.getSnapshot)',
    '  const manual = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.manualSnapshot())',
    '  const forced = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.forcedReadSnapshot())',
  ].join('\n')
  const fresh = [
    '  // Subscribe to a counter, then read the sets directly: set-identity based subscriptions were',
    '  // suspected of keeping a stale snapshot (the panel showed manual(0) while the store had it).',
    '  useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)',
    '  const finished = sessionActivity.getSnapshot()',
    '  const manual = sessionActivity.manualSnapshot()',
    '  const forced = sessionActivity.forcedReadSnapshot()',
  ].join('\n')
  if (t.includes(old)) {
    t = t.replace(old, fresh)
    fs.writeFileSync(f, t, 'utf8')
    console.log('DebugPanel: revision 订阅')
  }
}

// 3) SidebarQueue：同理
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const olds = [
    '  const finished = useSyncExternalStore(sessionActivity.subscribe, sessionActivity.getSnapshot)',
    '  const manualUnread = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.manualSnapshot())',
    '  const forcedRead = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.forcedReadSnapshot())',
  ]
  for (const old of olds) {
    if (t.includes(old)) {
      const name = old.includes('getSnapshot') ? 'finished' : old.includes('manualSnapshot') ? 'manualUnread' : 'forcedRead'
      const read = old.includes('getSnapshot') ? 'sessionActivity.getSnapshot()' : old.includes('manualSnapshot') ? 'sessionActivity.manualSnapshot()' : 'sessionActivity.forcedReadSnapshot()'
      t = t.replace(old, `  useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)\n  const ${name} = ${read}`)
      console.log('SidebarQueue:', name, '→ revision')
    }
  }
  fs.writeFileSync(f, t, 'utf8')
}
