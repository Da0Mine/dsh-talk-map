import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('function normalizeStore(')) {
  t = t.replace(
    `function useObserved<T>(store: unknown, fallback: T): T {`,
    `/** Older builds expose \`sessions.list\` as a getter function; 0.3 exposes the store itself. */
function normalizeStore(store: unknown): unknown {
  if (typeof store !== 'function') return store
  try {
    const value = (store as () => unknown)()
    return value === undefined || value === null ? undefined : value
  } catch {
    return undefined
  }
}

function useObserved<T>(store: unknown, fallback: T): T {`,
  )
}
t = t.replace(
  `useObserved(services?.sessions?.list, EMPTY_SESSIONS as unknown)`,
  `useObserved(normalizeStore(services?.sessions?.list), EMPTY_SESSIONS as unknown)`,
)
t = t.replace(
  `useObserved(workspaceStore, EMPTY_WORKSPACES as unknown)`,
  `useObserved(normalizeStore(workspaceStore), EMPTY_WORKSPACES as unknown)`,
)
t = t.replace(
  `useObserved(statusStore, emptyStatus as unknown)`,
  `useObserved(normalizeStore(statusStore), emptyStatus as unknown)`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('store 归一化已加')
