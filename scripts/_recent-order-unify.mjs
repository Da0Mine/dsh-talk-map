import fs from 'node:fs'

// StatusRail：最近区顺序完全交给共享计算（不再用本地 recentOrder）
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const start = t.indexOf('  const recentEntriesOrdered = useMemo(() => {')
  const end = t.indexOf('  const visibleRecentEntries', start)
  if (start < 0 || end < 0) throw new Error('recentEntriesOrdered block not found')
  t = t.slice(0, start) + `  // Order comes from the shared computation (last read first) — no surface-local list, which is
  // why the two rails used to disagree.
  const recentEntriesOrdered = useMemo(() => [...(props.recent ?? [])], [props.recent])
` + t.slice(end)
  // 移除最近区的拖拽绑定与位移样式（拖动只作用于上方队列）
  t = t.replace(/onPointerDown=\{event => \{ recentDrag\.begin\(event, entry\.cardId\) \}\}/g, '')
  t = t.replace(/, event => \{ recentDrag\.begin\(event, entry\.cardId\) \}/g, '')
  t = t.replace(
    /                    ref=\{element => \{ recentDrag\.register\(entry\.cardId, element\) \}\}\n/g,
    '',
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail: 最近区改为共享顺序')
}

// SidebarQueue：同样
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const start = t.indexOf('  const recentRowsOrdered = useMemo(() => {')
  const end = t.indexOf('  const pinnedExtraRows', start)
  if (start < 0 || end < 0) throw new Error('recentRowsOrdered block not found')
  t = t.slice(0, start) + `  // Shared order only (see the map rail).
  const recentRowsOrdered = recentRows
` + t.slice(end)
  t = t.replace(/onPointerDown=\{event => \{ recentDrag\.begin\(event, row\.sessionId\) \}\}/g, '')
  t = t.replace(
    /                  ref=\{element => \{ recentDrag\.register\(row\.sessionId, element\) \}\}\n/g,
    '',
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 最近区改为共享顺序')
}
