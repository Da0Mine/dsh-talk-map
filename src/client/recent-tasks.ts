/**
 * 「最近的任务」, computed once so the map rail and the sidebar queue cannot drift apart.
 *
 * They used to compute it from different sources — the rail from the board's cards, the queue from
 * the session list — which is why the two lists disagreed. The rule both must follow:
 *
 *   running → finished (待查看) → read → recent, newest read on top.
 *
 * Anything still lamped belongs to the queue above, so it is excluded here; anything that never
 * finished is excluded too (no history entry).
 */
export interface RecentTaskEntry {
  cardId: string
  sessionId: string
  title: string
  /** Timestamp used for sorting only. */
  stamp: number
  updatedAt?: number
  preview?: string
}

export interface RecentTaskInput {
  /** Board cards (already filtered to the inbox board by the caller). */
  cards: readonly { cardId: string; sessionId: string }[]
  /** Sessions shown in the queue above (pending lamps / drafts) — never repeated here. */
  listed: ReadonlySet<string>
  /** Sessions that have finished at least once. */
  history: ReadonlyMap<string, number>
  /** Session → when it was last read; falls back to the finish time. */
  readMarks: ReadonlyMap<string, number>
  title: (sessionId: string) => string
  updatedAt: (sessionId: string) => number | undefined
  preview: (sessionId: string) => string | undefined
  limit: number
  /**
   * The conversation being viewed right now. It is pinned to the top of the strip for as long as
   * it is being viewed — even if it never finished (history) — and falls back to its natural place
   * (or disappears) as soon as another conversation is selected.
   */
  promoted?: RecentTaskEntry | undefined
  /** More conversations to float to the top (viewed stack): only ones the queue above does not list. */
  promotedList?: readonly RecentTaskEntry[] | undefined
  /**
   * Predicates used to synthesize entries for finished sessions that have no board card yet
   * (the map creates cards lazily). Both surfaces pass the same ones, so the two lists match.
   */
  sessionIds?: readonly string[]
  isHidden?: (sessionId: string) => boolean
  /** The session currently waits for review: the strip shows the same lamp as the queue. */
  isDone?: (sessionId: string) => boolean
  /** Manual order shared by both surfaces; entries it names come first, in that order. */
  manualOrder?: readonly string[]
}

export function computeRecentTasks(input: RecentTaskInput): RecentTaskEntry[] {
  const rows: RecentTaskEntry[] = []
  for (const card of input.cards) {
    if (input.listed.has(card.sessionId)) continue
    if (!input.history.has(card.sessionId)) continue
    const updatedAt = input.updatedAt(card.sessionId)
    const preview = input.preview(card.sessionId)
    rows.push({
      cardId: card.cardId,
      sessionId: card.sessionId,
      title: input.title(card.sessionId),
      stamp: updatedAt ?? 0,
      ...(updatedAt !== undefined ? { updatedAt } : {}),
      ...(preview !== undefined && preview !== '' ? { preview } : {}),
      ...(input.isDone?.(card.sessionId) === true ? { lamp: 'done' as const } : {}),
    })
  }
  // Finished sessions without a card: synthesized so the rail and the queue agree.
  const onBoard = new Set(rows.map(row => row.sessionId))
  for (const sessionId of input.sessionIds ?? []) {
    if (onBoard.has(sessionId)) continue
    if (input.listed.has(sessionId)) continue
    if (!input.history.has(sessionId)) continue
    if (input.isHidden?.(sessionId) === true) continue
    const updatedAt = input.updatedAt(sessionId)
    const preview = input.preview(sessionId)
    rows.push({
      cardId: sessionId,
      sessionId,
      title: input.title(sessionId),
      stamp: updatedAt ?? 0,
      ...(updatedAt !== undefined ? { updatedAt } : {}),
      ...(preview !== undefined && preview !== '' ? { preview } : {}),
      ...(input.isDone?.(sessionId) === true ? { lamp: 'done' as const } : {}),
    })
  }

  const seenAt = (sessionId: string): number =>
    input.readMarks.get(sessionId) ?? input.history.get(sessionId) ?? 0
  rows.sort((a, b) => seenAt(b.sessionId) - seenAt(a.sessionId))
  if (input.manualOrder !== undefined && input.manualOrder.length > 0) {
    const rank = new Map(input.manualOrder.map((sessionId, index) => [sessionId, index]))
    const known = rows.filter(row => rank.has(row.sessionId))
      .sort((a, b) => (rank.get(a.sessionId) ?? 0) - (rank.get(b.sessionId) ?? 0))
    const rest = rows.filter(row => !rank.has(row.sessionId))
    rows.length = 0
    rows.push(...known, ...rest)
  }

  // A conversation that is on screen right now floats to the top of the strip, temporarily.
  // It only does so when the queue above does not already list it (then it belongs there).
  // Viewed conversations float to the top of the strip — the active one plus the viewing stack —
  // unless the queue above already lists them (then they belong there). Previously only the
  // active session was floated, so switching to another conversation dropped the old card out of
  // the sidebar entirely when it had no finished history to sit in the strip by itself.
  // The conversation being viewed right now goes first; the rest of the viewed stack follows
  // (most recently viewed next). Previously promotedList came first and the active one last,
  // so the card you were looking at sat behind the previously viewed ones.
  const promotedAll = [
    ...(input.promoted === undefined ? [] : [input.promoted]),
    ...(input.promotedList ?? []),
  ]
  const prefix: RecentTaskEntry[] = []
  const floated = new Set<string>()
  for (const entry of promotedAll) {
    if (input.listed.has(entry.sessionId)) continue
    if (floated.has(entry.sessionId)) continue
    floated.add(entry.sessionId)
    prefix.push(entry)
  }
  const kept = prefix.length === 0
    ? rows
    : [...prefix, ...rows.filter(row => !floated.has(row.sessionId))]
  // The viewed prefix does not eat into the recent-history budget.
  return kept.slice(0, input.limit + prefix.length)
}
