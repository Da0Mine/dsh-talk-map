import fs from 'node:fs'
const f = 'src/client/session-alerts.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

// 1) record whether the failure happened while the session was already the main view
const onErrorOld = `  const onError = (...args: unknown[]): void => {
    const sessionId = args[0]
    if (typeof sessionId !== 'string') return
    const detail = typeof args[1] === 'string' ? args[1] : 'error'
    alerts.set(sessionId, detail)
    publish()
  }`
if (!t.includes(onErrorOld)) throw new Error('onError not found')
t = t.replace(onErrorOld, `  // A failure raised while its session is ALREADY the main view is not acknowledged by that
  // view: the shell's completionFailed flag is unread-only and the reconcile below used to clear
  // this alert the moment the turn end refreshed the list, so a run that failed under your eyes
  // ("本轮运行失败 terminated: other side closed (UND_ERR_SOCKET)") left no lamp at all.
  const raisedInView = new Set<string>()
  const isMain = (sessionId: string): boolean =>
    (list.getSnapshot().byId[sessionId]?.retainedBy?.mainView ?? 0) > 0
  const onError = (...args: unknown[]): void => {
    const sessionId = args[0]
    if (typeof sessionId !== 'string') return
    const detail = typeof args[1] === 'string' ? args[1] : 'error'
    alerts.set(sessionId, detail)
    if (isMain(sessionId)) raisedInView.add(sessionId)
    else raisedInView.delete(sessionId)
    publish()
  }`)

// 2) clear only when the alert predates the view; keep it while the failing view stays open
const reconcileOld = `  // Opening the session as the main view acknowledges the failure.
  const reconcile = (): void => {
    if (alerts.size === 0) return
    const state = list.getSnapshot()
    let changed = false
    for (const id of [...alerts.keys()]) {
      const row = state.byId[id]
      if (row === undefined) continue
      if ((row.retainedBy?.mainView ?? 0) > 0) {
        alerts.delete(id)
        changed = true
      }
    }
    if (changed) publish()
  }`
if (!t.includes(reconcileOld)) throw new Error('reconcile not found')
t = t.replace(reconcileOld, `  // Opening the session as the main view acknowledges a failure raised while it was NOT on
  // screen. A failure raised in view stays (that is the failure the user wants to see on the
  // board); leaving the view arms the acknowledgement, coming back clears it.
  const reconcile = (): void => {
    if (alerts.size === 0) return
    const state = list.getSnapshot()
    let changed = false
    for (const id of [...alerts.keys()]) {
      if (state.byId[id] === undefined) continue
      const main = (state.byId[id]?.retainedBy?.mainView ?? 0) > 0
      if (!main) {
        raisedInView.delete(id)
        continue
      }
      if (raisedInView.has(id)) continue
      alerts.delete(id)
      changed = true
    }
    if (changed) publish()
  }`)

// 3) a new run supersedes the failure, drop the in-view marker too
t = t.replace(`    if (typeof sessionId === 'string' && args[1] === true && alerts.delete(sessionId)) publish()`,
`    if (typeof sessionId === 'string' && args[1] === true) {
      raisedInView.delete(sessionId)
      if (alerts.delete(sessionId)) publish()
    }`)

fs.writeFileSync(f, t, 'utf8')
console.log('session-alerts patched')
