/**
 * One-time repair for the 2026-12-18 card flood.
 *
 * 0.8.98 shipped a "ghost prune" that removed every card whose session was absent from the
 * session list snapshot (sessions.byId). On startup that snapshot arrives in pieces, so the prune
 * wiped the whole board; the auto-sync then re-imported the sessions at fresh positions (twice —
 * one batch of duplicates) and the map came up covered with cards.
 *
 * What survives a removal is `global.layoutMemory`: removeCard stores the card's slot there before
 * deleting it ("so a re-import restores the arrangement"). Every card of the flood still has that
 * entry, so the original layout can be rebuilt: drop the duplicate cards of a session, then put the
 * survivor back on its remembered slot. Runs once (localStorage flag), after the board has loaded.
 */
import { canvas } from './canvas-store.ts'
import type { Card } from '../shared/model.ts'

const FLAG = 'dsh.talk-map.repair-20261218'

export function repairFloodedBoard(): () => void {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(FLAG) === '1') return () => {}
  } catch {
    /* storage blocked: still try once per session */
  }

  let done = false
  const attempt = (): void => {
    if (done) return
    const state = canvas.get()
    if (state.phase !== 'ready') return
    const global = state.global
    if (global === null) return
    const memory = global.layoutMemory ?? {}
    const cards = state.cards

    // One card per session: keep the earliest (the real one), drop the re-imported duplicates.
    const bySession = new Map<string, string[]>()
    for (const [cardId, card] of Object.entries(cards)) {
      const list = bySession.get(card.sessionId)
      if (list === undefined) bySession.set(card.sessionId, [cardId])
      else list.push(cardId)
    }
    const dropped = new Set<string>()
    for (const ids of bySession.values()) {
      if (ids.length <= 1) continue
      ids.sort((a, b) => (cards[a]?.createdAt ?? 0) - (cards[b]?.createdAt ?? 0))
      for (const extra of ids.slice(1)) {
        dropped.add(extra)
        canvas.removeCard(extra)
      }
    }

    // Put every surviving card back on its remembered slot.
    const points: Record<string, { x: number; y: number }> = {}
    for (const [cardId, card] of Object.entries(cards)) {
      if (dropped.has(cardId)) continue
      const remembered = memory[card.sessionId]
      if (remembered === undefined) continue
      if (card.x === remembered.x && card.y === remembered.y) continue
      points[cardId] = { x: remembered.x, y: remembered.y }
    }
    if (Object.keys(points).length > 0) canvas.moveCards(points)

    done = true
    try { localStorage.setItem(FLAG, '1') } catch { /* ignore */ }
    console.info('[dsh-talk-map] board repair done', {
      cards: Object.keys(cards).length,
      duplicatesRemoved: dropped.size,
      moved: Object.keys(points).length,
    })
  }

  const unsubscribe = canvas.subscribe(attempt)
  attempt()
  return unsubscribe
}

/** Kept for type import clarity; Card is the board's card shape. */
export type RepairedCard = Card
