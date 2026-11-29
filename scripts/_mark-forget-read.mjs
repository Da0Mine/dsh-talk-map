import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  markFinished(sessionId: string): void {
    hydrated.delete(sessionId)`,
  `  markFinished(sessionId: string): void {
    hydrated.delete(sessionId)
    // "Unread" also means "not read yet": drop the read record, otherwise the queue keeps hiding
    // the row (it skips a done lamp for sessions that were already opened) and the mark looks
    // like it did nothing.
    readArchive.forget(sessionId)`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('markFinished: 清除已读记录')
