import fs from 'node:fs'

// MapCanvas：视角变化时上报
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('sessionActivity.markViewing')) {
    t = t.replace(
      `  useEffect(() => {
    if (viewingSessionId !== undefined) rememberOpenedSession(viewingSessionId)
  }, [viewingSessionId])`,
      `  useEffect(() => {
    if (viewingSessionId !== undefined) rememberOpenedSession(viewingSessionId)
    sessionActivity.markViewing(viewingSessionId)
  }, [viewingSessionId])`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('MapCanvas: 上报视角')
  }
}

// SidebarQueue：同样
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('sessionActivity.markViewing')) {
    t = t.replace(
      `  const membersByGroup`,
      `  const membersByGroup`,
    )
    // 在 activeSession 轮询之后加一个 effect
    t = t.replace(
      `    const timer = setInterval(tick, 500)
    return () => { clearInterval(timer) }
  }, [])`,
      `    const timer = setInterval(tick, 500)
    return () => { clearInterval(timer) }
  }, [])
  // Report the viewed conversation so a mark made from this menu is released only when the
  // conversation is shown again (leaving and coming back, or opening/closing the map).
  useEffect(() => { sessionActivity.markViewing(activeSession) }, [activeSession])`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 上报视角')
  }
}
