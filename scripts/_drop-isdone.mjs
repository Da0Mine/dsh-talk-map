import fs from 'node:fs'

for (const f of ['src/client/MapCanvas.tsx', 'src/client/SidebarQueue.tsx']) {
  let t = fs.readFileSync(f, 'utf8')
  const before = t
  t = t.replace(/\n\s*isDone: sessionId => (finishedById|finished)\.has\(sessionId\),/g, '')
  if (t !== before) {
    fs.writeFileSync(f, t, 'utf8')
    console.log(f + ': 移除 isDone')
  } else {
    console.log(f + ': 无 isDone')
  }
}
