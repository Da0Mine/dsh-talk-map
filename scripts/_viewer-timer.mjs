import fs from 'node:fs'

// 内侧：去掉 sessions.current（它与"瞄准镜"不同源，曾导致置顶错人）
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const viewingSessionId = currentSessionId() ?? mainViewSessionId ?? sessions.current ?? lastOpenedSession()`,
    `  const viewingSessionId = currentSessionId() ?? mainViewSessionId ?? lastOpenedSession()`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: 去掉 sessions.current')
}

// 外侧：同一顺序 + 定时重算（不再依赖 sessions 身份变化）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  const activeSession = useMemo(() => {
    // Same order as the map rail's reticle: currentSessionId() first, main view second.
    const direct = currentSessionId()
    if (direct !== undefined) return direct
    for (const [sessionId, summary] of Object.entries(sessions.byId)) {
      if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
    }
    return sessions.current ?? lastOpenedSession()
  }, [sessions])`,
    `  // Same expression as the map rail, and re-evaluated on a timer: the sidebar does not re-render
  // when you merely switch conversations, so a memo keyed on the session list went stale and the
  // promotion looked dead outside the map.
  const [activeSession, setActiveSession] = useState<string | undefined>(() => currentSessionId() ?? lastOpenedSession())
  useEffect(() => {
    const resolve = (): string | undefined => {
      const direct = currentSessionId()
      if (direct !== undefined) return direct
      for (const [sessionId, summary] of Object.entries(sessionsRef.current.byId)) {
        if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
      }
      return lastOpenedSession()
    }
    const tick = (): void => {
      setActiveSession(previous => {
        const next = resolve()
        return next === previous ? previous : next
      })
    }
    tick()
    const timer = setInterval(tick, 500)
    return () => { clearInterval(timer) }
  }, [])`,
  )
  // 需要一个 sessions 的 ref 供定时器读取最新值
  if (!t.includes('sessionsRef')) {
    t = t.replace(
      `  const localPinSet = useSyncExternalStore(localPins.subscribe, () => localPins.get())`,
      `  const localPinSet = useSyncExternalStore(localPins.subscribe, () => localPins.get())
  const sessionsRef = useRef(sessions)
  sessionsRef.current = sessions`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 定时重算观看者')
}
