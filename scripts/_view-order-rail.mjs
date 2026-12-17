import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// --- StatusRail ---
{
  const f = 'src/client/StatusRail.tsx'
  let t = read(f)
  if (!t.includes("from './view-order.ts'")) {
    t = t.replace(`import { sharedOrder } from './shared-order.ts'`, `import { sharedOrder } from './shared-order.ts'
import { viewOrder } from './view-order.ts'`)
  }
  const orderLine = `  const sharedOrderIds = useSyncExternalStore(sharedOrder.subscribe, sharedOrder.get) as string[]`
  if (!t.includes(orderLine)) throw new Error('StatusRail sharedOrderIds not found')
  if (!t.includes('viewedOrder = useSyncExternalStore(viewOrder.subscribe')) {
    t = t.replace(orderLine, orderLine + `
  const viewedOrder = useSyncExternalStore(viewOrder.subscribe, viewOrder.get) as string[]`)
  }
  const oldBlock = `  const orderedWithViewing = useMemo(() => {
    const viewing = props.currentSessionId
    if (viewing === undefined) return ordered
    const index = ordered.findIndex(entry => entry.sessionId === viewing)
    if (index <= 0) return ordered
    return [ordered[index]!, ...ordered.slice(0, index), ...ordered.slice(index + 1)]
  }, [ordered, props.currentSessionId])`
  if (!t.includes(oldBlock)) throw new Error('orderedWithViewing block not found')
  t = t.replace(oldBlock, `  /**
   * Viewed conversations stay at the front (most recently viewed first), exactly like the sidebar
   * queue: opening another card pushes the previous one down instead of restoring its old place.
   */
  const orderedWithViewing = useMemo(() => {
    if (viewedOrder.length === 0) return ordered
    const rank = new Map(viewedOrder.map((sessionId, index) => [sessionId, index]))
    const viewed = ordered
      .filter(entry => rank.has(entry.sessionId))
      .sort((a, b) => (rank.get(a.sessionId) ?? 0) - (rank.get(b.sessionId) ?? 0))
    if (viewed.length === 0) return ordered
    return [...viewed, ...ordered.filter(entry => !rank.has(entry.sessionId))]
  }, [ordered, viewedOrder])`)
  write(f, t)
}

// --- MapCanvas ---
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  if (!t.includes("from './view-order.ts'")) {
    t = t.replace(/^import \{ sharedOrder \} from '\.\/shared-order\.ts'$/m, `import { sharedOrder } from './shared-order.ts'\nimport { viewOrder } from './view-order.ts'`)
  }
  if (!t.includes('viewOrder.promote(viewingSessionId)')) {
    const anchor = `    if (viewingSessionId !== undefined) rememberOpenedSession(viewingSessionId)`
    if (!t.includes(anchor)) throw new Error('viewingSessionId effect not found')
    t = t.replace(anchor, anchor + `
    if (viewingSessionId !== undefined) viewOrder.promote(viewingSessionId)`)
  }
  const manual = `    manualOrder: [...sharedOrder.get()],`
  if (!t.includes(manual)) throw new Error('MapCanvas manualOrder line not found')
  t = t.replace(manual, `    // Recently viewed first (persistent), then the manual drag order.
    manualOrder: [...viewOrder.get(), ...sharedOrder.get()],`)
  // make recentEntries re-render when viewOrder changes: subscribe once near the top of the component
  const subAnchor = `  const viewingSessionId = currentSessionId() ?? mainViewSessionId ?? lastOpenedSession()`
  if (!t.includes(subAnchor)) throw new Error('viewingSessionId declaration not found')
  if (!t.includes('useSyncExternalStore(viewOrder.subscribe')) {
    t = t.replace(subAnchor, subAnchor + `
  // Re-render the rail/strip when the viewed order changes (viewing another conversation).
  useSyncExternalStore(viewOrder.subscribe, viewOrder.get)`)
  }
  write(f, t)
}
