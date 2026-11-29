import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('const forcedReadIds')) {
  t = t.replace(
    `  const finishedById = useSyncExternalStore(sessionActivity.subscribe, sessionActivity.getSnapshot)`,
    `  const finishedById = useSyncExternalStore(sessionActivity.subscribe, sessionActivity.getSnapshot)
  const forcedReadIds = useSyncExternalStore(sessionActivity.subscribe, sessionActivity.forcedReadSnapshot)`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('forcedReadIds 已声明')
}
