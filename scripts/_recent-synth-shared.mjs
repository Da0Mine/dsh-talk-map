import fs from 'node:fs'
const f = 'src/client/recent-tasks.ts'
let t = fs.readFileSync(f, 'utf8')

// 让共享计算自己合成"没有卡片"的已完成会话，两侧传同样的谓词 → 结果必然一致
t = t.replace(
  `  promoted?: RecentTaskEntry | undefined
}`,
  `  promoted?: RecentTaskEntry | undefined
  /**
   * Predicates used to synthesize entries for finished sessions that have no board card yet
   * (the map creates cards lazily). Both surfaces pass the same ones, so the two lists match.
   */
  sessionIds?: readonly string[]
  isHidden?: (sessionId: string) => boolean
}`,
)

t = t.replace(
  `  const seenAt = (sessionId: string): number =>`,
  `  // Finished sessions without a card: synthesized so the rail and the queue agree.
  const onBoard = new Set(rows.map(row => row.sessionId))
  for (const sessionId of input.sessionIds ?? []) {
    if (onBoard.has(sessionId)) continue
    if (input.listed.has(sessionId)) continue
    if (!input.history.has(sessionId)) continue
    if (input.isHidden?.(sessionId) === true) continue
    const updatedAt = input.updatedAt(sessionId)
    const preview = input.preview(sessionId)
    rows.push({
      cardId: sessionId,
      sessionId,
      title: input.title(sessionId),
      stamp: updatedAt ?? 0,
      ...(updatedAt !== undefined ? { updatedAt } : {}),
      ...(preview !== undefined && preview !== '' ? { preview } : {}),
    })
  }

  const seenAt = (sessionId: string): number =>`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('recent-tasks: 合成条目进共享计算')
