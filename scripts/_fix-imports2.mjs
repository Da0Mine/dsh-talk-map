import fs from 'node:fs'

{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `import { claimBatchIntent, closeMapPanel, currentSessionId, getServices, mapUi, openSessionInUi, uiWorkspaceService } from './map-state.ts'`,
    `import { claimBatchIntent, closeMapPanel, currentSessionId, getServices, lastOpenedSession, mapUi, openSessionInUi, rememberOpenedSession, uiWorkspaceService } from './map-state.ts'`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas import 补全')
}

{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `import { closeMapPanel, currentSessionId, getServices, openSessionInUi } from './map-state.ts'`,
    `import { closeMapPanel, currentSessionId, getServices, lastOpenedSession, openSessionInUi } from './map-state.ts'`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue import 补全')
}
