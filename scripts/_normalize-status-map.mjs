import fs from 'node:fs'

// 1) 导出 toStatusMap
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace('function toStatusMap(input: unknown)', 'export function toStatusMap(input: unknown)')
  fs.writeFileSync(f, t, 'utf8')
}

// 2) SidebarQueue：快照统一成 Map
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('toStatusMap(statusNormalizedRaw') && !t.includes('toStatusMap(statusRaw)')) {
    const before = `  const statusById = useSyncExternalStore(
    typeof status?.subscribe === 'function' ? (listener) => status.subscribe!(listener) : NO_SUBSCRIBE,
    typeof status?.getSnapshot === 'function' ? () => status.getSnapshot!() : () => emptyStatus,
  )`
    if (!t.includes(before)) throw new Error('statusById block missing')
    t = t.replace(before, `  const statusRaw = useSyncExternalStore(
    typeof status?.subscribe === 'function' ? (listener) => status.subscribe!(listener) : NO_SUBSCRIBE,
    typeof status?.getSnapshot === 'function' ? () => status.getSnapshot!() : () => emptyStatus,
  )
  // 0.3 hands back a record; every consumer below calls .get().
  const statusById = useMemo(() => toStatusMap(statusRaw), [statusRaw])`)
    t = t.replace(
      `import { sessionActivity } from './session-activity.ts'`,
      `import { sessionActivity, toStatusMap } from './session-activity.ts'`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
}

// 3) MapCanvas：同一处理（它直接用 props.useSessionStatus 的快照）
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `  const statusById = typeof props.useSessionStatus === 'function'
    ? props.useSessionStatus(status => status)
    : EMPTY_STATUS`
  if (t.includes(before) && !t.includes('toStatusMap(statusRaw)')) {
    t = t.replace(before, `  const statusRaw = typeof props.useSessionStatus === 'function'
    ? props.useSessionStatus(status => status)
    : EMPTY_STATUS
  const statusById = useMemo(() => toStatusMap(statusRaw), [statusRaw])`)
    t = t.replace(
      `import { allSessionTitles, setCardTable, setTitleResolver, setTitleTable, withDisplayTitles } from './map-state.ts'`,
      `import { allSessionTitles, setCardTable, setTitleResolver, setTitleTable, withDisplayTitles } from './map-state.ts'
import { toStatusMap } from './session-activity.ts'`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
}
console.log('状态快照统一成 Map')
