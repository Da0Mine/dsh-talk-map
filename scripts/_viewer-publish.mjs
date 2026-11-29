import fs from 'node:fs'

// 1) MapCanvas：把"当前会话"持续写给模块，供外侧栏读取（它本来就能正确判定）
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('rememberOpenedSession(viewingSessionId)')) {
    t = t.replace(
      `  const recentEntries = useMemo<StatusRailEntry[]>(() => computeRecentTasks({`,
      `  // Publish the resolved viewer to the module so the sidebar queue (where the map is closed and
  // the Host's own signal is stale) promotes the very same conversation.
  useEffect(() => {
    if (viewingSessionId !== undefined) rememberOpenedSession(viewingSessionId)
  }, [viewingSessionId])

  const recentEntries = useMemo<StatusRailEntry[]>(() => computeRecentTasks({`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('MapCanvas: 持续同步观看者')
  }
}

// 2) 最近区：撤掉拖拽绑定（与"按最后看完排序"冲突）；队列区拖拽保留
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(`                      ref={element => { recentDrag.register(entry.cardId, element) }}\n`, '')
  t = t.replace(/, event => \{ recentDrag\.begin\(event, entry\.cardId\) \}/g, '')
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail: 撤销最近区拖拽')
}

{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(`                  ref={element => { recentDrag.register(row.sessionId, element) }}\n`, '')
  t = t.replace(`                  onPointerDown={event => { recentDrag.begin(event, row.sessionId) }}\n`, '')
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 撤销最近区拖拽')
}
