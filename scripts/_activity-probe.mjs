import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('__activity')) {
  t += `
// Test-only introspection: the offline harness cannot otherwise see why a mark survives.
// Guarded by the same ?queue=1 flag the harness page uses.
if (typeof window !== 'undefined' && new URLSearchParams(location.search).has('queue')) {
  ;(window as unknown as Record<string, unknown>).__activity = {
    finished,
    manualUnread,
    readOverride,
    lastUnread,
    lastRunning,
  }
}
`
  fs.writeFileSync(f, t, 'utf8')
  console.log('加测试探针 __activity')
}
