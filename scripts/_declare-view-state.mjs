import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.startsWith('const lastUnread = new Map'))
if (at < 0) throw new Error('lastUnread declaration missing')
if (!lines.slice(at, at + 6).join('\n').includes('viewedAt')) {
  lines.splice(at + 1, 0,
    '/** Monotonic "this conversation was shown" counter, plus the counter of its last unread mark. */',
    'let viewSeq = 0',
    'const viewedAt = new Map<string, number>()',
    'const markedView = new Map<string, number>()',
  )
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('声明已补到第', at + 2, '行')
}
