import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  // The snapshots — not the sets — are what the components read, so publish them
  // or the restored marks stay invisible until something else changes.
  publish()
}`,
  `  // Drop subagent ids carried over from older builds before they reach any snapshot: they are not
  // user tasks and they were what pushed the store into quota errors.
  let cleaned = false
  for (const sessionId of [...finished]) if (isSubagentId(sessionId)) { finished.delete(sessionId); cleaned = true }
  for (const sessionId of [...interrupted]) if (isSubagentId(sessionId)) { interrupted.delete(sessionId); cleaned = true }
  for (const sessionId of [...history.keys()]) if (isSubagentId(sessionId)) { history.delete(sessionId); cleaned = true }
  if (cleaned) debugLog('cleaned subagent leftovers')
  // The snapshots — not the sets — are what the components read, so publish them
  // or the restored marks stay invisible until something else changes.
  publish()
  if (cleaned) persist()
}`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('启动即清理子代理历史')
