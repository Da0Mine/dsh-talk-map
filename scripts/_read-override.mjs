import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes('readOverride')) {
  t = t.replace(
    'const manualUnread = new Set<string>()',
    'const manualUnread = new Set<string>()\n/** Ids the user marked as read while the Host still reports them unread: do not re-import. */\nconst readOverride = new Set<string>()',
  )
  // acknowledge 记下覆盖
  t = t.replace(
    `  acknowledge(sessionId: string): void {
    readArchive.mark(sessionId)`,
    `  acknowledge(sessionId: string): void {
    readArchive.mark(sessionId)
    readOverride.add(sessionId)`,
  )
  // 新的一轮开始 / 宿主已读 → 解除覆盖
  t = t.replace(
    `      if (running || blocked) {
        // A new run (or a question) supersedes both marks.`,
    `      if (running || blocked) {
        readOverride.delete(sessionId)
        // A new run (or a question) supersedes both marks.`,
  )
  t = t.replace(
    `      if (typeof unread === 'boolean') lastUnread.set(sessionId, unread)`,
    `      if (typeof unread === 'boolean') lastUnread.set(sessionId, unread)
      if (unread === false) readOverride.delete(sessionId)`,
  )
  // 导入处跳过覆盖
  t = t.replace(
    `      if (unread === true && !finished.has(sessionId)) {`,
    `      if (unread === true && !finished.has(sessionId) && !readOverride.has(sessionId)) {`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('readOverride 已加')
}
