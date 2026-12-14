import fs from 'node:fs'
// MapCanvas
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `import { allSessionTitles, setCardTable, setTitleResolver, setTitleTable } from './map-state.ts'`
  if (!t.includes('withDisplayTitles }') && !t.includes('withDisplayTitles,')) {
    if (!t.includes(before)) throw new Error('mapcanvas import anchor missing')
    t = t.replace(before, `import { allSessionTitles, setCardTable, setTitleResolver, setTitleTable, withDisplayTitles } from './map-state.ts'`)
  }
  fs.writeFileSync(f, t, 'utf8')
}
// SidebarQueue
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `import { closeMapPanel, currentSessionId, getServices, lastOpenedSession, openSessionInUi } from './map-state.ts'`
  if (!t.includes('withDisplayTitles }') && !t.includes('withDisplayTitles,')) {
    if (!t.includes(before)) throw new Error('sidebar import anchor missing')
    t = t.replace(before, `import { closeMapPanel, currentSessionId, getServices, lastOpenedSession, openSessionInUi, withDisplayTitles } from './map-state.ts'`)
  }
  fs.writeFileSync(f, t, 'utf8')
}
console.log('两处 import 已补')
