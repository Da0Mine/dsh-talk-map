import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes("from './debug-log.ts'")) {
  t = t.replace(/^import /m, `import { debugLog } from './debug-log.ts'\nimport `)
}

// 记录"谁清掉了标记"
t = t.replace(
  `      if (running || blocked) {
        readOverride.delete(sessionId)`,
  `      if (running || blocked) {
        if (finished.has(sessionId) || manualUnread.has(sessionId)) {
          debugLog(\`release run/blocked \${sessionId.slice(0, 10)}\`)
        }
        readOverride.delete(sessionId)`,
)
t = t.replace(
  `        if (readElsewhere || cameBackToIt) {
          finished.delete(sessionId)`,
  `        if (readElsewhere || cameBackToIt) {
          debugLog(\`release \${readElsewhere ? 'readElsewhere' : 'cameBackToIt'} \${sessionId.slice(0, 10)}\`)
          finished.delete(sessionId)`,
)
t = t.replace(
  `    const hadOverride = !readOverride.has(sessionId)`,
  `    if (finished.has(sessionId) || manualUnread.has(sessionId)) {
      debugLog(\`release acknowledge \${sessionId.slice(0, 10)}\`)
    }
    const hadOverride = !readOverride.has(sessionId)`,
)
t = t.replace(
  `    const removed = finished.delete(sessionId) || interrupted.delete(sessionId)`,
  `    if (finished.has(sessionId) || manualUnread.has(sessionId)) {
      debugLog(\`release forget \${sessionId.slice(0, 10)}\`)
    }
    const removed = finished.delete(sessionId) || interrupted.delete(sessionId)`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('释放路径已打点')
