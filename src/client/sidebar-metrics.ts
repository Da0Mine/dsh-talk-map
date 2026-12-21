/**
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
