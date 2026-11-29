import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 1) 记录"看过"的顺序号
t = t.replace(
  `  /** The user is looking at it now: stop advertising it as unread/interrupted. */`,
  `  /**
   * Lazy viewing bookkeeping. "Marking as unread while you are looking at it" must survive until you
   * actually look at it again — leaving and coming back, or opening and closing the map. Every rail
   * reports the conversation it is showing; a mark older than the latest view of that id is cleared.
   */
  markViewing(sessionId: string | undefined): void {
    if (sessionId === undefined) return
    viewSeq += 1
    viewedAt.set(sessionId, viewSeq)
    publish()
  },
  /** The user is looking at it now: stop advertising it as unread/interrupted. */`,
)

// 2) markFinished 记下"标记时的视角序号"
t = t.replace(
  `  markFinished(sessionId: string): void {
    hydrated.delete(sessionId)
    if (finished.has(sessionId)) return
    finished.add(sessionId)
    persist()
    publish()
  },`,
  `  markFinished(sessionId: string): void {
    hydrated.delete(sessionId)
    finished.add(sessionId)
    // Valid for the current view only: the next time this conversation is shown again the mark is
    // released (see observe), which is the lazy behaviour the menu promises.
    markedEpoch.set(sessionId, panelEpoch)
    markedView.set(sessionId, viewSeq)
    persist()
    publish()
  },`,
)

// 3) 模块级状态
t = t.replace(
  `  const markedEpoch = new Map<string, number>()`,
  `  const markedEpoch = new Map<string, number>()`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('session-activity: markViewing / markFinished 视角')
