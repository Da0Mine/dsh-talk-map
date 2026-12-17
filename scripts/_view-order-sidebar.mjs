import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

// import
if (!t.includes("from './view-order.ts'")) {
  t = t.replace(`import { sharedOrder } from './shared-order.ts'`, `import { sharedOrder } from './shared-order.ts'
import { viewOrder } from './view-order.ts'`)
}

// subscribe after queueOrder line
const queueOrderLine = `  const queueOrder = useSyncExternalStore(sharedOrder.subscribe, sharedOrder.get) as string[]`
if (!t.includes(queueOrderLine)) throw new Error('queueOrder line not found')
if (!t.includes('viewedOrder = useSyncExternalStore(viewOrder.subscribe')) {
  t = t.replace(queueOrderLine, queueOrderLine + `
  const viewedOrder = useSyncExternalStore(viewOrder.subscribe, viewOrder.get) as string[]`)
}

// promote on view (next to markViewing)
const markViewing = `  useEffect(() => { sessionActivity.markViewing(activeSession) }, [activeSession])`
if (!t.includes(markViewing)) throw new Error('markViewing line not found')
if (!t.includes('viewOrder.promote(activeSession)')) {
  t = t.replace(markViewing, markViewing + `
  // Viewing a card promotes it for good: it keeps the front slot, and viewing the next card
  // pushes it down by one instead of restoring its old place.
  useEffect(() => { if (activeSession !== undefined) viewOrder.promote(activeSession) }, [activeSession])`)
}

// replace rowsWithViewing temporary promotion with the persistent view order
const oldWithViewing = `  /** The viewed conversation floats to the front of whichever section it belongs to. */
  const rowsWithViewing = useMemo(() => {
    if (activeSession === undefined) return rows
    const index = rows.findIndex(row => row.sessionId === activeSession)
    if (index <= 0) return rows
    return [rows[index]!, ...rows.slice(0, index), ...rows.slice(index + 1)]
  }, [rows, activeSession])`
if (!t.includes(oldWithViewing)) throw new Error('rowsWithViewing block not found')
t = t.replace(oldWithViewing, `  /**
   * Viewed conversations stay at the front, most recently viewed first; the rest keep the
   * priority/drag order. This replaces the old "float to the top only while on screen" rule.
   */
  const rowsWithViewing = useMemo(() => {
    if (viewedOrder.length === 0) return rows
    const rank = new Map(viewedOrder.map((sessionId, index) => [sessionId, index]))
    const viewed = rows
      .filter(row => rank.has(row.sessionId))
      .sort((a, b) => (rank.get(a.sessionId) ?? 0) - (rank.get(b.sessionId) ?? 0))
    if (viewed.length === 0) return rows
    return [...viewed, ...rows.filter(row => !rank.has(row.sessionId))]
  }, [rows, viewedOrder])`)

// recent strip: viewed order first, then the drag order
const manualOrderLine = `    manualOrder: [...queueOrder],`
if (!t.includes(manualOrderLine)) throw new Error('manualOrder line not found')
t = t.replace(manualOrderLine, `    manualOrder: [...viewedOrder, ...queueOrder],`)

// dependency arrays: recentRows memo deps include queueOrder? check and add viewedOrder
fs.writeFileSync(f, t, 'utf8')
console.log('SidebarQueue patched')
