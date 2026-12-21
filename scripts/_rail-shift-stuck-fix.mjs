import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const anchor = `  const [shift, setShift] = useState<Record<string, number>>({})`
if (!t.includes(anchor)) throw new Error('shift state anchor not found')
t = t.replace(anchor, anchor + `
  /** Owns the rAF that clears the FLIP shift; must not be cancelled by the effect cleanup. */
  const shiftClear = useRef(0)`)

const oldEffect = `  // FLIP for status-driven moves; dragging has its own gap logic below.
  useLayoutEffect(() => {
    if (drag !== null) return
    const next = new Map<string, number>()
    const deltas: Record<string, number> = {}
    const scrollTop = panelRef.current?.scrollTop ?? 0
    for (const [cardId, element] of slotsRef.current) {
      // Content coordinates: a scroll must not read as a reorder delta.
      const top = element.getBoundingClientRect().top + scrollTop
      next.set(cardId, top)
      const before = prevTops.current.get(cardId)
      if (before === undefined || Math.abs(before - top) < 1) continue
      deltas[cardId] = before - top
    }
    prevTops.current = next
    if (Object.keys(deltas).length === 0) return
    setShift(deltas)
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => { setShift({}) })
    })
    return () => {
      cancelAnimationFrame(outer)
      if (inner !== 0) cancelAnimationFrame(inner)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, drag === null])`
if (!t.includes(oldEffect)) throw new Error('FLIP effect not found')
t = t.replace(oldEffect, `  // FLIP for status-driven moves; dragging has its own gap logic below.
  useLayoutEffect(() => {
    const cancelClear = (): void => {
      if (shiftClear.current !== 0) {
        cancelAnimationFrame(shiftClear.current)
        shiftClear.current = 0
      }
    }
    const settle = (): void => setShift(current => (Object.keys(current).length === 0 ? current : {}))
    if (drag !== null) {
      cancelClear()
      settle()
      return
    }
    const next = new Map<string, number>()
    const deltas: Record<string, number> = {}
    const scrollTop = panelRef.current?.scrollTop ?? 0
    for (const [cardId, element] of slotsRef.current) {
      // Content coordinates: a scroll must not read as a reorder delta.
      const top = element.getBoundingClientRect().top + scrollTop
      next.set(cardId, top)
      const before = prevTops.current.get(cardId)
      if (before === undefined || Math.abs(before - top) < 1) continue
      deltas[cardId] = before - top
    }
    prevTops.current = next
    if (Object.keys(deltas).length === 0) {
      // A previous shift must still be released even when this run has no new delta: status
      // updates can re-run the effect between the flipped frame and its clearing rAF, and the
      // old cleanup cancelled that rAF — the shift then stuck forever and translated those
      // cards out of the list (empty slots: 「卡片突然消失，过一会儿又出现」).
      cancelClear()
      settle()
      return
    }
    cancelClear()
    setShift(deltas)
    // The clear is owned by this ref, NOT by the effect cleanup (which dies on every re-render
    // caused by the next status tick).
    shiftClear.current = requestAnimationFrame(() => {
      shiftClear.current = requestAnimationFrame(() => {
        shiftClear.current = 0
        setShift({})
      })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, drag === null])`)
fs.writeFileSync(f, t, 'utf8')
console.log('StatusRail FLIP clear fixed')
