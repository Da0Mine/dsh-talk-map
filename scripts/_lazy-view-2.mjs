import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 状态声明
t = t.replace(
  `  const lastUnread = new Map<string, boolean | undefined>()`,
  `  const lastUnread = new Map<string, boolean | undefined>()
  /** Monotonic "this conversation was shown" counter, plus the last mark's counter. */
  let viewSeq = 0
  const viewedAt = new Map<string, number>()
  const markedView = new Map<string, number>()`,
)

// observe 里：看过它之后（viewedAt > markedView）释放标记
t = t.replace(
  `        const readElsewhere = previousUnread === true && unread === false`,
  `        // Lazy release: the conversation has been shown again since it was marked unread.
        const shownAgain = (viewedAt.get(sessionId) ?? 0) > (markedView.get(sessionId) ?? 0)
        const readElsewhere = previousUnread === true && unread === false`,
)
t = t.replace(
  `        if (readElsewhere || cameBackToIt) {
          finished.delete(sessionId)
          markedEpoch.delete(sessionId)
          changed = true
        }`,
  `        if (readElsewhere || cameBackToIt || shownAgain) {
          finished.delete(sessionId)
          markedEpoch.delete(sessionId)
          markedView.delete(sessionId)
          changed = true
        }`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('observe: shownAgain 释放')
