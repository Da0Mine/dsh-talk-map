import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `    viewSeq += 1
    viewedAt.set(sessionId, viewSeq)
    publish()
  },`,
  `    viewSeq += 1
    viewedAt.set(sessionId, viewSeq)
    // No publish(): nothing renders from this, and notifying every subscriber on each view
    // made the rails re-render in a loop (cards stopped appearing at all).
  },`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('markViewing 不再 publish')
