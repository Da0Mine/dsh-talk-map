import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 1) 状态里加"标记时的观看者"，用于区分"切走再回来"与"一直看着"
if (!t.includes('markedViewer')) {
  t = t.replace(
    `  listeners: Set<() => void>`,
    `  /** Viewer at the moment the mark was made; a later return to it clears the mark. */
  markedViewer: Map<string, string | undefined>
  listeners: Set<() => void>`,
  )
  t = t.replace(
    `  listeners: new Set<() => void>(),`,
    `  markedViewer: new Map<string, string | undefined>(),
  listeners: new Set<() => void>(),`,
  )
  t = t.replace(
    'const markedView = shared.markedView',
    'const markedView = shared.markedView\nconst markedViewer = shared.markedViewer',
  )
}

// 2) markViewing：切回某个带手动标记的会话 = 重新看过 → 释放
t = t.replace(
  `    if (sessionId === lastViewer) return
    lastViewer = sessionId`,
  `    if (sessionId === lastViewer) return
    // Coming back to a conversation that was marked unread while it *was* the viewer means you
    // have now looked at it again: release the mark. Marks made while nothing was on screen (map
    // closed, no viewer) are not covered by this rule.
    if (sessionId !== undefined && manualUnread.has(sessionId) && markedViewer.get(sessionId) === sessionId) {
      debugLog('release cameBackToIt ' + sessionId.slice(0, 10))
      manualUnread.delete(sessionId)
      finished.delete(sessionId)
      markedEpoch.delete(sessionId)
      markedView.delete(sessionId)
      markedViewer.delete(sessionId)
      publish()
    }
    lastViewer = sessionId`,
)

// 3) markFinished：记下标记时的观看者
t = t.replace(
  `    markedEpoch.set(sessionId, panelEpoch)
    markedView.set(sessionId, viewSeq)`,
  `    markedEpoch.set(sessionId, panelEpoch)
    markedViewer.set(sessionId, lastViewer)
    markedView.set(sessionId, viewSeq)`,
)

// 4) 清理历史里的子代理 id（mnemon-run），它们把 localStorage 挤爆过
if (!t.includes('mnemon-run')) {
  t = t.replace(
    `function persistUnsafe(): void {`,
    `/** Subagent runs are not user tasks and must not accumulate in the persisted store. */
function isSubagentId(sessionId: string): boolean {
  return sessionId.startsWith('mnemon-run') || sessionId.startsWith('subagent-')
}

function persistUnsafe(): void {
  for (const sessionId of [...finished]) if (isSubagentId(sessionId)) finished.delete(sessionId)
  for (const sessionId of [...interrupted]) if (isSubagentId(sessionId)) interrupted.delete(sessionId)
  for (const sessionId of [...history.keys()]) if (isSubagentId(sessionId)) history.delete(sessionId)`,
  )
}
fs.writeFileSync(f, t, 'utf8')
console.log('切回释放 + 子代理历史清理')
