import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `    const resolve = (): string | undefined => {
      // Outside the map the Host's \`current\` is often stale; the session we last opened from the
      // UI is the reliable signal here, with the other two as fallbacks.
      const opened = lastOpenedSession()
      if (opened !== undefined) return opened
      const direct = currentSessionId()
      if (direct !== undefined) return direct
      for (const [sessionId, summary] of Object.entries(sessionsRef.current.byId)) {
        if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
      }
      return undefined
    }`,
  `    const resolve = (): string | undefined => {
      // Order matters and \`lastOpenedSession()\` must NOT be first: the map writes it only while it
      // is open, so after closing the map it froze — which is exactly why the 查看中 chip stayed on
      // the first card you opened. \`currentSessionId()\` is the same signal the map rail trusts.
      const direct = currentSessionId()
      if (direct !== undefined) return direct
      for (const [sessionId, summary] of Object.entries(sessionsRef.current.byId)) {
        if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
      }
      return lastOpenedSession()
    }`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('SidebarQueue: currentSessionId 优先')
