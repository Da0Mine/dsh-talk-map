import fs from 'node:fs'
const f = 'src/client/session-alerts.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `  const onStatus = (...args: unknown[]): void => {
    const sessionId = args[0]
    // A new run supersedes the previous failure.
    if (typeof sessionId === 'string' && args[1] === true) {
      raisedInView.delete(sessionId)
      if (alerts.delete(sessionId)) publish()
    }
  }`
if (!t.includes(before)) throw new Error('onStatus block not found')
t = t.replace(before, `  // A new run does NOT clear the failure any more: after an error the session often resumes
  // by itself (auto-resume sends 「继续任务」 within the same millisecond — e.g. 商汤小浣熊 499
  // client-aborted), and clearing here meant the error lamp never showed for that kind of
  // failure. The alert now lives until the user acknowledges it (opens the session again).
  const onStatus = (...args: unknown[]): void => {
    if (typeof args[0] !== 'string') return
  }`)
fs.writeFileSync(f, t, 'utf8')
console.log('session-alerts: no longer clears on new run')
