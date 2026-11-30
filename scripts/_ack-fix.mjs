import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.trim().startsWith('acknowledge(sessionId: string): void {'))
if (at < 0) throw new Error('acknowledge missing')
let end = at
for (let i = at; i < lines.length; i += 1) {
  if (lines[i].trim() === '},') { end = i; break }
}
const block = [
  '  acknowledge(sessionId: string): void {',
  '    // Order matters: hadOverride must be read BEFORE adding, otherwise the publish that tells',
  '    // the rails about the override never fires and the lamp stays on screen.',
  '    const hadOverride = !readOverride.has(sessionId)',
  '    readArchive.mark(sessionId)',
  '    readOverride.add(sessionId)',
  '    hydrated.delete(sessionId)',
  '    const removedFinished = finished.delete(sessionId)',
  '    manualUnread.delete(sessionId)',
  '    const removedInterrupted = interrupted.delete(sessionId)',
  '    if (removedFinished || removedInterrupted || hadOverride) {',
  '      persist()',
  '      publish()',
  '    }',
  '  },',
]
lines.splice(at, end - at + 1, ...block)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('acknowledge 已重写')
