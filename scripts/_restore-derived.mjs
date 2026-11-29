import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('const unpinnedRecentEntries')) {
  t = t.replace(
    `  const recentEntriesOrdered = useMemo(() => [...(props.recent ?? [])], [props.recent])`,
    `  const recentEntriesOrdered = useMemo(() => [...(props.recent ?? [])], [props.recent])
  const pinnedRecentEntries = recentEntriesOrdered.filter(entry => isPinnedSession(localPinSet, entry.sessionId))
  const unpinnedRecentEntries = recentEntriesOrdered.filter(entry => !isPinnedSession(localPinSet, entry.sessionId))`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('补回 pinned/unpinned 派生列表')
}
