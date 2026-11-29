import fs from 'node:fs'

// 1) session-activity：单独记录"手动标记"的集合
{
  const f = 'src/client/session-activity.ts'
  const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
  let t = lines.join('\n')
  if (!t.includes('manualUnread')) {
    t = t.replace('const hydrated = new Set<string>()', 'const hydrated = new Set<string>()\n/** Marks the user made by hand: they must win over the "main view counts as read" rule. */\nconst manualUnread = new Set<string>()')
    t = t.replace(
      `  markFinished(sessionId: string): void {
    hydrated.delete(sessionId)`,
      `  markFinished(sessionId: string): void {
    hydrated.delete(sessionId)
    manualUnread.add(sessionId)`,
    )
    // 释放路径统一清掉手动标记
    t = t.replaceAll('          finished.delete(sessionId)\n', '          finished.delete(sessionId)\n          manualUnread.delete(sessionId)\n')
    t = t.replace(
      `    const removedFinished = finished.delete(sessionId)`,
      `    const removedFinished = finished.delete(sessionId)
    manualUnread.delete(sessionId)`,
    )
    t = t.replace(
      `    const removed = finished.delete(sessionId) || interrupted.delete(sessionId)`,
      `    manualUnread.delete(sessionId)
    const removed = finished.delete(sessionId) || interrupted.delete(sessionId)`,
    )
    // 对外暴露
    t = t.replace(
      `  isFinished(sessionId: string): boolean {`,
      `  /** True only for marks the user made from the menu (not host-derived lamps). */
  isManualUnread(sessionId: string): boolean {
    return manualUnread.has(sessionId)
  },
  isFinished(sessionId: string): boolean {`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('session-activity: manualUnread')
  }
}
