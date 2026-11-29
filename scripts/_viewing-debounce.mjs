import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// markViewing：同一会话重复上报不再推进序号（否则标记刚打上就被"重新看过"释放）
t = t.replace(
  `  markViewing(sessionId: string | undefined): void {
    if (sessionId === undefined) return
    viewSeq += 1
    viewedAt.set(sessionId, viewSeq)`,
  `  markViewing(sessionId: string | undefined): void {
    if (sessionId === undefined) return
    // Only an actual change of the conversation counts. The rails re-report the same id on many
    // renders; bumping on every report released a freshly made mark within a frame.
    if (sessionId === lastViewer) return
    lastViewer = sessionId
    viewSeq += 1
    viewedAt.set(sessionId, viewSeq)`,
)

// lastViewer 状态
t = t.replace(
  `  let viewSeq = 0`,
  `  let viewSeq = 0
  let lastViewer: string | undefined`,
)

// markFinished：让"看过的序号"与标记序号持平，避免自我释放
t = t.replace(
  `    markedEpoch.set(sessionId, panelEpoch)
    markedView.set(sessionId, viewSeq)`,
  `    markedEpoch.set(sessionId, panelEpoch)
    markedView.set(sessionId, viewSeq)
    if ((viewedAt.get(sessionId) ?? 0) < viewSeq) viewedAt.set(sessionId, viewSeq)`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('markViewing 去抖 + markFinished 对齐')
