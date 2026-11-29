import fs from 'node:fs'

// 1) recent-tasks：结果按共享顺序排（拖动写入 sharedOrder → 两侧一致）
{
  const f = 'src/client/recent-tasks.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  sessionIds?: readonly string[]
  isHidden?: (sessionId: string) => boolean`,
    `  sessionIds?: readonly string[]
  isHidden?: (sessionId: string) => boolean
  /** Manual order shared by both surfaces; entries it names come first, in that order. */
  manualOrder?: readonly string[]`,
  )
  t = t.replace(
    `  const seenAt = (sessionId: string): number =>`,
    `  if (input.manualOrder !== undefined && input.manualOrder.length > 0) {
    const rank = new Map(input.manualOrder.map((sessionId, index) => [sessionId, index]))
    const known = rows.filter(row => rank.has(row.sessionId))
      .sort((a, b) => (rank.get(a.sessionId) ?? 0) - (rank.get(b.sessionId) ?? 0))
    const rest = rows.filter(row => !rank.has(row.sessionId))
    rows.length = 0
    rows.push(...known, ...rest)
  }

  const seenAt = (sessionId: string): number =>`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('recent-tasks: manualOrder')
}
