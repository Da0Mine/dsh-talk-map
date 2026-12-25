/**
 * Vertical reorder, driven the way the native sidebar drives it.
 *
 * DSH's own session rows use ONE gesture for both verbs: the row is a native drag source that sets
 * `application/x-dsh-session` (so the composer / tab strip accept it) and also sets
 * `text/plain`; rows inside the list accept the drop with `dropEffect = 'move'` and commit the new
 * order, while a drop outside that accepts a Session sets `dropEffect = 'copy'` and the pending
 * reorder is discarded at dragend. That is exactly what this hook now implements, so a card can be
 * dragged out AND dragged to reorder without a modifier or a second handle.
 *
 * Two details survive from the pointer implementation and matter:
 *  - Row centres are captured ONCE at the drag start (measuring live positions fed the shift back
 *    into the measurement and made neighbours jitter).
 *  - The post-commit FLIP correction runs from requestAnimationFrame after the commit, not from an
 *    effect keyed on the id array.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

/** The MIME the host uses for "a Session is being dragged" (value = SessionId). */
export const SESSION_DRAG_TYPE = 'application/x-dsh-session'

export interface ReorderOptions {
  /** Optional priority bucket per id: a row may only be dropped inside its own bucket. */
  bucketOf?: (id: string) => number
}

export interface ReorderApi {
  /** Id being dragged, so the row can lift. */
  draggingId: string | undefined
  /** Pointer travel since the press, for the lift offset. */
  offsetY: number
  /** How far a given row should slide to open a gap. */
  shiftOf: (id: string) => number
  /** Post-commit correction (FLIP), so a released row settles instead of jumping. */
  flipOf: (id: string) => number
  /** True only on the first FLIP frame, where the row must not animate toward its offset. */
  flipping: boolean
  /** True right after a real drag, so the row's own click does not fire. */
  shouldIgnoreClick: () => boolean
  /** Native drag source handlers: one gesture for reorder and for dragging the Session out. */
  /** Pointer mode (map rail): press anywhere on the row to reorder it. */
  begin: (event: React.PointerEvent<HTMLElement>, id: string) => void
  beginHtml: (event: React.DragEvent<HTMLElement>, id: string) => void
  overHtml: (event: React.DragEvent<HTMLElement>) => void
  dropHtml: (event: React.DragEvent<HTMLElement>) => void
  endHtml: (event: React.DragEvent<HTMLElement>) => void
  register: (id: string, element: HTMLElement | null) => void
}

interface DragState {
  /** Which gesture started this: the pointer path must not react to a native drag's pointercancel. */
  source: 'pointer' | 'html'
  id: string
  index: number
  startY: number
  /** Row height + gap, measured when the drag started. */
  step: number
  /** Row centres captured when the drag started. */
  centres: number[]
  /** Viewport top of every slot at that moment: the exact geometry a drop has to reproduce. */
  slots: number[]
}

const CLICK_GUARD_MS = 350
/** Below this, a correction is snapped instead of animated (see the FLIP block). */
const FLIP_MIN_DELTA = 24

export function useReorder(
  ids: readonly string[],
  apply: (next: string[]) => void,
  options: ReorderOptions = {},
): ReorderApi {
  const slots = useRef(new Map<string, HTMLElement>())
  const idsRef = useRef(ids)
  idsRef.current = ids
  const bucketRef = useRef(options.bucketOf)
  bucketRef.current = options.bucketOf
  const [drag, setDrag] = useState<DragState | null>(null)
  const [hover, setHover] = useState(-1)
  const [flip, setFlip] = useState<Record<string, number>>({})
  const [offsetY, setOffsetY] = useState(0)
  const [flipPhase, setFlipPhase] = useState<0 | 1 | 2>(2)
  const dragEndAt = useRef(0)
  /** A drop already committed this gesture; dragend must not commit a second time. */
  const committed = useRef(false)
  // Written ONLY by startAt / finish / endHtml. A render-time `dragRef.current = drag` used to
  // overwrite it with the stale null state between dragstart and the first dragover, which is why
  // the native drag looked dead.
  const dragRef = useRef<DragState | null>(null)
  const hoverRef = useRef(-1)
  hoverRef.current = hover

  const register = useCallback((id: string, element: HTMLElement | null) => {
    if (element === null) slots.current.delete(id)
    else slots.current.set(id, element)
  }, [])

  /** Capture the list geometry once, at the moment the gesture starts. */
  const startAt = useCallback((id: string, clientY: number, source: 'pointer' | 'html'): DragState | null => {
    const list = idsRef.current
    const index = list.indexOf(id)
    if (index < 0) return null
    const element = slots.current.get(id)
    const height = element === undefined ? 0 : element.getBoundingClientRect().height
    const next = slots.current.get(list[index + 1])
    const gap = element === undefined || next === undefined
      ? 8
      : Math.max(0, next.getBoundingClientRect().top - element.getBoundingClientRect().bottom)
    const centres = list.map(rowId => {
      const row = slots.current.get(rowId)
      if (row === undefined) return Number.NaN
      const rect = row.getBoundingClientRect()
      return rect.top + rect.height / 2
    })
    const slotTops = list.map(rowId => {
      const row = slots.current.get(rowId)
      return row === undefined ? Number.NaN : row.getBoundingClientRect().top
    })
    const state: DragState = { source, id, index, startY: clientY, step: height + gap, centres, slots: slotTops }
    committed.current = false
    // Write the ref NOW: a drop can arrive in the same tick as the dragstart (synthetic events do,
    // and a fast real gesture can too), and the handlers read the ref.
    dragRef.current = state
    setDrag(state)
    setHover(index)
    return state
  }, [])

  /** Which slot the pointer is over, honouring the bucket restriction. */
  const targetAt = useCallback((clientY: number): number => {
    const current = dragRef.current
    if (current === null) return -1
    const bucketOf = bucketRef.current
    const ownBucket = bucketOf === undefined ? undefined : bucketOf(current.id)
    let target = current.index
    let bestDistance = Number.POSITIVE_INFINITY
    current.centres.forEach((centre, index) => {
      if (Number.isNaN(centre)) return
      const id = idsRef.current[index]
      if (id === undefined) return
      if (bucketOf !== undefined && bucketOf(id) !== ownBucket) return
      const distance = Math.abs(clientY - centre)
      if (distance < bestDistance) {
        bestDistance = distance
        target = index
      }
    })
    return target
  }, [])

  /** Commit (or abandon) the gesture and run the FLIP correction. */
  const finish = useCallback((target: number) => {
    const current = dragRef.current
    if (current === null) return
    const list = idsRef.current
    const from = list.indexOf(current.id)
    const willReorder = from >= 0 && target >= 0 && target !== from

    const before = new Map<string, number>()
    if (willReorder) {
      for (const id of list) {
        const element = slots.current.get(id)
        if (element === undefined) continue
        before.set(id, element.getBoundingClientRect().top)
      }
      const next = [...list]
      next.splice(from, 1)
      next.splice(target, 0, current.id)
      committed.current = true
      apply(next)
    }

    // Only a real reorder should swallow the click that follows. Marking every pointer-up as a
    // "drag end" made shouldIgnoreClick() true for 350ms after an ordinary click, so a clicked or
    // double-clicked card in the rail's 「最近的任务」 list never reached its handler.
    if (willReorder) dragEndAt.current = Date.now()
    setFlipPhase(0)
    dragRef.current = null
    setDrag(null)
    setHover(-1)
    setOffsetY(0)

    if (before.size === 0) {
      requestAnimationFrame(() => { setFlipPhase(2) })
      return
    }
    requestAnimationFrame(() => {
      const deltas: Record<string, number> = {}
      for (const [id, top] of before) {
        const element = slots.current.get(id)
        if (element === undefined) continue
        const after = element.getBoundingClientRect().top
        const delta = top - after
        if (Math.abs(delta) > 1) deltas[id] = delta
      }
      for (const [id, delta] of Object.entries(deltas)) {
        if (Math.abs(delta) <= FLIP_MIN_DELTA) delete deltas[id]
      }
      setFlip(deltas)
      if (Object.keys(deltas).length === 0) {
        requestAnimationFrame(() => { setFlipPhase(2) })
        return
      }
      requestAnimationFrame(() => {
        setFlipPhase(1)
        requestAnimationFrame(() => {
          setFlip({})
          setFlipPhase(2)
        })
      })
    })
  }, [apply])

  const shiftOf = useCallback((id: string): number => {
    if (drag === null || id === drag.id || hover < 0) return 0
    const list = idsRef.current
    const from = list.indexOf(id)
    if (from < 0 || hover === drag.index) return 0
    const next = [...list]
    next.splice(drag.index, 1)
    next.splice(hover, 0, drag.id)
    const to = next.indexOf(id)
    if (to < 0 || to === from) return 0
    const fromTop = drag.slots[from]
    const toTop = drag.slots[to]
    if (fromTop === undefined || toTop === undefined) return 0
    if (Number.isNaN(fromTop) || Number.isNaN(toTop)) return 0
    return toTop - fromTop
  }, [drag, hover])

  const flipOf = useCallback((id: string): number => flip[id] ?? 0, [flip])
  const shouldIgnoreClick = useCallback(() => Date.now() - dragEndAt.current < CLICK_GUARD_MS, [])

  // ---- native drag source / drop target -------------------------------------
  /** Pointer mode, still used by the map's own rail (it has no external drag target). */
  const begin = useCallback((event: React.PointerEvent<HTMLElement>, id: string) => {
    if (event.button !== 0) return
    if ((event.target as HTMLElement).closest('button') !== null) return
    const state = startAt(id, event.clientY, 'pointer')
    if (state === null) return
    setOffsetY(0)
    event.preventDefault()
  }, [startAt])

  const beginHtml = useCallback((event: React.DragEvent<HTMLElement>, id: string) => {
    const dataTransfer = event.dataTransfer
    if (dataTransfer !== null) {
      try {
        // Hide the browser's own ghost: the card itself follows the pointer, and two moving
        // copies read as a glitch. A 1x1 transparent IMAGE attached to the document (a detached
        // canvas can make Chromium drop the drag entirely).
        const ghost = new Image()
        ghost.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
        ghost.style.position = 'fixed'
        ghost.style.top = '-10px'
        ghost.style.left = '-10px'
        ghost.width = 1
        ghost.height = 1
        document.body.appendChild(ghost)
        dataTransfer.setDragImage(ghost, 0, 0)
        window.setTimeout(() => { ghost.remove() }, 0)
      } catch {
        // Refusing the ghost only costs the duplicate; the drag still works.
      }
      try {
        // Same payload the host's own rows set: the Session id, under the Session drag type.
        dataTransfer.setData(SESSION_DRAG_TYPE, id)
        dataTransfer.setData('text/plain', id)
        dataTransfer.effectAllowed = 'copyMove'
      } catch {
        // A refused setData still allows the in-list reorder below.
      }
    }
    startAt(id, event.clientY, 'html')
  }, [startAt])

  const overHtml = useCallback((event: React.DragEvent<HTMLElement>) => {
    if (dragRef.current === null) return
    // Accepting the drop is what makes `dropEffect = 'move'` stick; a target outside the list that
    // accepts the Session sets 'copy' instead, and endHtml then discards the pending reorder.
    event.preventDefault()
    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = 'move'
    // Follow the pointer: the dragged row is translated by this, exactly like the pointer path.
    const current = dragRef.current
    if (current !== null) setOffsetY(event.clientY - current.startY)
    const target = targetAt(event.clientY)
    if (target >= 0) setHover(target)
  }, [targetAt])

  const dropHtml = useCallback((event: React.DragEvent<HTMLElement>) => {
    if (dragRef.current === null) return
    event.preventDefault()
    const target = targetAt(event.clientY)
    finish(target >= 0 ? target : hoverRef.current)
  }, [finish, targetAt])

  const endHtml = useCallback((event: React.DragEvent<HTMLElement>) => {
    if (dragRef.current === null) return
    if (committed.current) {
      setDrag(null)
      setHover(-1)
      return
    }
    // Dropped on an acceptor outside the list (composer / tab strip): keep the order as it was.
    const effect = event.dataTransfer === null ? 'none' : event.dataTransfer.dropEffect
    if (effect === 'copy') {
      dragEndAt.current = Date.now()
      setDrag(null)
      setHover(-1)
      setFlipPhase(2)
      return
    }
    // Released inside the list without a drop event (browser quirk): commit the hovered slot.
    finish(hoverRef.current)
  }, [finish])

  useEffect(() => {
    // A native drag also fires pointercancel; without this guard the restored pointer path ended
    // the HTML5 gesture on its first dragover.
    if (drag === null || drag.source !== 'pointer') return
    const onMove = (event: PointerEvent): void => {
      if (event.buttons === 0) { finish(hoverRef.current); return }
      setOffsetY(event.clientY - drag.startY)
      const target = targetAt(event.clientY)
      if (target >= 0) setHover(target)
    }
    const onUp = (): void => { finish(hoverRef.current) }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [drag, finish, targetAt])

  return {
    draggingId: drag?.id,
    offsetY,
    shiftOf,
    flipOf,
    flipping: flipPhase === 0,
    shouldIgnoreClick,
    begin,
    beginHtml,
    overHtml,
    dropHtml,
    endHtml,
    register,
  }
}

/** Re-exported for callers that need the raw type in a handler signature. */
export type SessionDragType = typeof SESSION_DRAG_TYPE
