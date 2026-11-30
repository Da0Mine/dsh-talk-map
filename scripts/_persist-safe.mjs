import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 1) persist 不能抛：localStorage 写满时 setItem 会 throw，若在 publish 之前抛，UI 永远收不到通知
//    （这正是"标记写进去了但面板/列表毫无变化"的最可能解释：finished 已有 500+ 条）
if (!t.includes('lastPersistError')) {
  t = t.replace(
    'let snapshot: ReadonlySet<string> = new Set()',
    'let snapshot: ReadonlySet<string> = new Set()\n/** Last storage failure, surfaced by the debug panel. */\nlet lastPersistError: string | undefined',
  )
  t = t.replace(
    `function persist(): void {
  const now = Date.now()`,
    `function persist(): void {
  // Never throw: a full quota used to abort the caller before publish(), so a mark existed in
  // memory but every subscriber kept the old snapshot (the mark "did nothing").
  try {
    persistUnsafe()
  } catch (error) {
    lastPersistError = String(error).slice(0, 160)
  }
}

function persistUnsafe(): void {
  const now = Date.now()`,
  )
}

// 2) markFinished / acknowledge：先发布再落盘，任何一步失败都不影响通知
t = t.replace(
  `    markedEpoch.set(sessionId, panelEpoch)
    markedView.set(sessionId, viewSeq)
    if ((viewedAt.get(sessionId) ?? 0) < viewSeq) viewedAt.set(sessionId, viewSeq)
    persist()
    publish()
  },`,
  `    markedEpoch.set(sessionId, panelEpoch)
    markedView.set(sessionId, viewSeq)
    if ((viewedAt.get(sessionId) ?? 0) < viewSeq) viewedAt.set(sessionId, viewSeq)
    publish()
    persist()
  },`,
)
t = t.replace(
  `    if (removedFinished || removedInterrupted || hadOverride) {
      persist()
      publish()
    }`,
  `    if (removedFinished || removedInterrupted || hadOverride) {
      publish()
      persist()
    }`,
)

// 3) 暴露给面板
if (!t.includes('lastError()')) {
  t = t.replace(
    `  /** Subscribable view of the hand-made marks (the rails pass it to lampOf). */`,
    `  /** Storage failure text for the debug panel (undefined when everything is fine). */
  lastError(): string | undefined {
    return lastPersistError
  },
  /** Subscribable view of the hand-made marks (the rails pass it to lampOf). */`,
  )
}

fs.writeFileSync(f, t, 'utf8')
console.log('persist 不再抛；发布先于落盘')
