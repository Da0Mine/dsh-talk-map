import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')

// 回到 useSyncExternalStore（语义与 151/151 时一致），但先用 typeof 探针确认 store 形状，
// 形状不对就退回静态快照 —— 只防崩溃，不改行为。
const pairs = [
  {
    before: `  const sessionsRaw = useObserved(normalizeStore(services?.sessions?.list), EMPTY_SESSIONS as unknown)`,
    after: `  const list = normalizeStore(services?.sessions?.list) as { subscribe?: (l: () => void) => () => void; getSnapshot?: () => SessionListState } | undefined
  const sessionsRaw = useSyncExternalStore(
    typeof list?.subscribe === 'function' ? (listener) => list.subscribe!(listener) : NO_SUBSCRIBE,
    typeof list?.getSnapshot === 'function' ? () => list.getSnapshot!() : emptySnapshot,
  )`,
  },
  {
    before: `  const statusById = useObserved(normalizeStore(statusStore), emptyStatus as unknown)`,
    after: `  const status = normalizeStore(statusStore) as { subscribe?: (l: () => void) => () => void; getSnapshot?: () => ReadonlyMap<string, SessionStatusFact> } | undefined
  const statusById = useSyncExternalStore(
    typeof status?.subscribe === 'function' ? (listener) => status.subscribe!(listener) : NO_SUBSCRIBE,
    typeof status?.getSnapshot === 'function' ? () => status.getSnapshot!() : () => emptyStatus,
  )`,
  },
  {
    before: `  const workspaceState = useObserved(normalizeStore(workspaceStore), EMPTY_WORKSPACES as unknown)`,
    after: `  const ws = normalizeStore(workspaceStore) as { subscribe?: (l: () => void) => () => void; getSnapshot?: () => { archivedSessionIds?: readonly string[] } } | undefined
  const workspaceState = useSyncExternalStore(
    typeof ws?.subscribe === 'function' ? (listener) => ws.subscribe!(listener) : NO_SUBSCRIBE,
    typeof ws?.getSnapshot === 'function' ? () => ws.getSnapshot!() : emptyWorkspaces,
  )`,
  },
]

for (const pair of pairs) {
  if (!t.includes(pair.before)) throw new Error('missing: ' + pair.before.slice(0, 40))
  t = t.replace(pair.before, pair.after)
}
fs.writeFileSync(f, t, 'utf8')
console.log('订阅改回 useSyncExternalStore（带形状探针）')
