import fs from 'node:fs'

// 1) 撤掉基于时间的守卫（它把正常点开卡片也拦了，probe「点开该会话」直接失败）
for (const f of ['src/client/SidebarQueue.tsx', 'src/client/MapCanvas.tsx']) {
  let t = fs.readFileSync(f, 'utf8')
  const before = t
  t = t.split('\n').filter(line => line.trim() !== 'if (menuJustClosed()) return').join('\n')
  t = t.replace(/, menuJustClosed,/, ',')
  t = t.replace(/import \{ menuJustClosed, RailCardMenu/, 'import { RailCardMenu')
  if (t !== before) {
    fs.writeFileSync(f, t, 'utf8')
    console.log(f, ': 守卫已撤')
  }
}

// 2) forget 不再清掉手动标记：它代表"会话没了/归档"，不是"你读过了"
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  const old = `  forget(sessionId: string): void {
    if (finished.has(sessionId)) readArchive.mark(sessionId)`
  const fresh = `  forget(sessionId: string): void {
    // A hand-made mark is the user's own statement and survives anything except acknowledge():
    // forget() is called by the sidebar's card click and by session removal, and both used to
    // silently wipe a mark made a moment earlier.
    if (manualUnread.has(sessionId)) {
      debugLog(\`keep forget \${sessionId.slice(0, 10)}\`)
      return
    }
    if (finished.has(sessionId)) readArchive.mark(sessionId)`
  if (!t.includes(old)) throw new Error('forget anchor missing')
  t = t.replace(old, fresh)
  fs.writeFileSync(f, t, 'utf8')
  console.log('forget 保留手动标记')
}
