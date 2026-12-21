import fs from 'node:fs'
// ---- 1) shared measured outer-sidebar card width ----
fs.writeFileSync('src/client/sidebar-metrics.ts', `/**
 * The outer sidebar's card width, measured from the DOM, so the map's inner rail can match it.
 *
 * The two rails used to disagree: the sidebar card fills the sidebar (width grows with the
 * window), while the inner rail pinned its card at CARD_W (224px). The inner cards then looked
 * squatter than the sidebar's and the rail window left an empty gutter. StatusRail derives its
 * own window width from its card width, so reporting the measured width here is all it takes.
 */
import { CARD_W } from './grid-layout.ts'

let measured: number | undefined
const listeners = new Set<() => void>()

export const sidebarCardWidth = {
  /** Measured sidebar card width, or the board's CARD_W before the sidebar has reported one. */
  get(): number {
    return measured ?? CARD_W
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
  /** Report a card width from the sidebar queue (called on mount and on sidebar resize). */
  report(width: number): void {
    const next = Math.round(width)
    if (!Number.isFinite(next) || next < 140) return
    if (next === measured) return
    measured = next
    for (const listener of [...listeners]) listener()
  },
}
`, 'utf8')
console.log('wrote sidebar-metrics.ts')

// ---- 2) SidebarQueue: measure the list's content width (card width) ----
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
  const imp = `import { sessionActivity, toStatusMap } from './session-activity.ts'`
  if (!t.includes(imp)) throw new Error('SidebarQueue import anchor not found')
  if (!t.includes('sidebar-metrics.ts')) t = t.replace(imp, imp + `\nimport { sidebarCardWidth } from './sidebar-metrics.ts'`)
  const anchor = `  const listRef = useRef<HTMLDivElement | null>(null)`
  if (!t.includes(anchor)) throw new Error('listRef not found')
  if (!t.includes('sidebarCardWidth.report(')) {
    t = t.replace(anchor, anchor + `

  // Keep the map's inner rail cards the same width as these cards (same aspect ratio, and the
  // rail window follows its card width instead of leaving a wide gutter).
  useEffect(() => {
    const list = listRef.current
    if (list === null) return
    const measure = (): void => {
      const style = getComputedStyle(list)
      const horizontal = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      sidebarCardWidth.report(list.clientWidth - horizontal)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => { observer.disconnect() }
  }, [])`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('patched SidebarQueue')
}

// ---- 3) MapCanvas: pass the measured width to the inner rail ----
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
  if (!t.includes(`sidebar-metrics.ts`)) {
    const imp = `import { viewOrder } from './view-order.ts'`
    if (!t.includes(imp)) throw new Error('MapCanvas viewOrder import not found')
    t = t.replace(imp, imp + `\nimport { sidebarCardWidth } from './sidebar-metrics.ts'`)
  }
  const anchor = `      <StatusRail
        entries={statusEntries}
        cardWidth={CARD_W}`
  if (!t.includes(anchor)) throw new Error('StatusRail props anchor not found')
  t = t.replace(anchor, `      <StatusRail
        entries={statusEntries}
        cardWidth={railCardWidth}`)
  // subscribe near the viewedOrder store read (top of CanvasInner body)
  const storeAnchor = `  const viewedOrder = useSyncExternalStore(viewOrder.subscribe, viewOrder.get) as string[]`
  if (!t.includes(storeAnchor)) throw new Error('viewedOrder store anchor not found')
  if (!t.includes('const railCardWidth')) {
    t = t.replace(storeAnchor, storeAnchor + `
  /** Inner rail cards match the outer sidebar card width (measured); CARD_W until reported. */
  const railCardWidth = useSyncExternalStore(sidebarCardWidth.subscribe, sidebarCardWidth.get)`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('patched MapCanvas')
}
