import fs from 'node:fs'
const f = 'src/client/recent-tasks.ts'
let t = fs.readFileSync(f, 'utf8')

t = t.replace(
  `  preview: (sessionId: string) => string | undefined
  limit: number
}`,
  `  preview: (sessionId: string) => string | undefined
  limit: number
  /**
   * The conversation being viewed right now. It is pinned to the top of the strip for as long as
   * it is being viewed — even if it never finished (history) — and falls back to its natural place
   * (or disappears) as soon as another conversation is selected.
   */
  promoted?: RecentTaskEntry | undefined
}`,
)

t = t.replace(
  `  rows.sort((a, b) => seenAt(b.sessionId) - seenAt(a.sessionId))
  return rows.slice(0, input.limit)`,
  `  rows.sort((a, b) => seenAt(b.sessionId) - seenAt(a.sessionId))
  // A conversation that is on screen right now floats to the top of the strip, temporarily.
  // It only does so when the queue above does not already list it (then it belongs there).
  const promoted = input.promoted
  const kept = promoted === undefined || input.listed.has(promoted.sessionId)
    ? rows
    : [promoted, ...rows.filter(row => row.sessionId !== promoted.sessionId)]
  return kept.slice(0, input.limit)`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('recent-tasks: promoted 支持')
