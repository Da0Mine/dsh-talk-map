/**
 * Remove map cards whose conversation no longer exists.
 *
 * The card lives in this plugin's own board state, independent of the Host's session list, so
 * deleting a conversation in the sidebar left its card behind forever — and, because the session
 * row was gone, the card rendered the placeholder "会话已不存在" in both the map and the sidebar
 * queue's「最近的任务」strip (that strip is derived from the board's cards).
 *
 * The session list is the Host's authority on existence: once the list has actually delivered a
 * snapshot, a card whose sessionId is absent from it is stale. A short grace period avoids
 * deleting on a momentary list blip (reconnect, a page of the list still loading).
 */
import { canvas } from './canvas-store.ts'
import { getServices } from './map-state.ts'
import type { SessionListState } from './dsh.ts'

/** How long a session may be missing before the card is dropped. */
const GRACE_MS = 2500

interface ListSurface {
  getSnapshot?: () => SessionListState
  subscribe?: (listener: () => void) => () => void
}

export function startGhostPrune(): () => void {
  const raw = getServices()?.sessions?.list as unknown
  if (raw === undefined || raw === null) return () => {}
  // 0.3 exposes an observable store; older builds exposed a getter function.
  const list = (typeof raw === 'function' ? (raw as () => unknown)() : raw) as ListSurface | undefined
  if (list === undefined || typeof list.getSnapshot !== 'function') return () => {}

  const pending = new Map<string, ReturnType<typeof setTimeout>>()
  /** Only prune after the list has proved it can deliver sessions — an empty first snapshot
   *  means "not loaded", not "everything was deleted". */
  let sawSessions = false

  const sweep = (): void => {
    let snapshot: SessionListState | undefined
    try { snapshot = list.getSnapshot?.() } catch { return }
    const byId = snapshot?.byId
    if (byId === undefined) return
    const count = Object.keys(byId).length
    if (count > 0) sawSessions = true
    if (!sawSessions) return
    if (snapshot?.phase === 'loading') return

    const cards = canvas.get().cards
    const missing = new Set<string>()
    for (const [cardId, card] of Object.entries(cards)) {
      const sessionId = (card as { sessionId?: string }).sessionId
      if (typeof sessionId !== 'string' || sessionId === '') continue
      if (byId[sessionId] !== undefined) continue
      missing.add(cardId)
    }

    for (const [cardId, timer] of [...pending]) {
      if (missing.has(cardId)) continue
      clearTimeout(timer)
      pending.delete(cardId)
    }
    for (const cardId of missing) {
      if (pending.has(cardId)) continue
      const timer = setTimeout(() => {
        pending.delete(cardId)
        const card = canvas.get().cards[cardId] as { sessionId?: string } | undefined
        if (card === undefined) return
        let latest: SessionListState | undefined
        try { latest = list.getSnapshot?.() } catch { return }
        if (card.sessionId !== undefined && latest?.byId?.[card.sessionId] !== undefined) return
        canvas.removeCard(cardId)
      }, GRACE_MS)
      pending.set(cardId, timer)
    }
  }

  let unsubscribe: (() => void) | undefined
  try {
    if (typeof list.subscribe === 'function') unsubscribe = list.subscribe(sweep)
  } catch {
    // Not subscribable: the initial sweep still runs.
  }
  sweep()
  return () => {
    if (unsubscribe !== undefined) unsubscribe()
    for (const timer of pending.values()) clearTimeout(timer)
    pending.clear()
  }
}
