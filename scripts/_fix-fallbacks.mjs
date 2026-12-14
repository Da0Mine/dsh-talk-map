import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`useObserved(services?.sessions?.list, emptySnapshot as unknown)`, `useObserved(services?.sessions?.list, EMPTY_SESSIONS as unknown)`)
t = t.replace(`useObserved(workspaceStore, emptyWorkspaces() as unknown)`, `useObserved(workspaceStore, EMPTY_WORKSPACES as unknown)`)
fs.writeFileSync(f, t, 'utf8')
console.log('fallback 改为稳定值')
