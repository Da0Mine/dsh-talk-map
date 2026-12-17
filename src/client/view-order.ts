/**
 * "Viewed" order: the conversation you open is promoted for good.
 *
 * The queue and the recent strip used to float the conversation on screen to the top only while it
 * was being viewed, and drop it back to its old place as soon as another one was selected. Now the
 * promotion sticks: viewing a card moves it to the front, viewing the next one pushes the previous
 * one down by a slot, and nothing is restored afterwards.
 *
 * Persisted like the drag order (session ids, most recently viewed first) so a restart keeps it.
 */
const STORAGE_KEY = 'dsh.talk-map.viewed.v1'
/** The list is a display preference; keep it bounded. */
const MAX_ENTRIES = 200

type Listener = () => void

const listeners = new Set<Listener>()
let order: string[] = []
let loaded = false
let snapshot: readonly string[] = order

function emit(): void {
  snapshot = order
  for (const listener of listeners) listener()
}

function load(): void {
  if (loaded) return
  loaded = true
  if (typeof localStorage === 'undefined') return
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return
    const next = parsed.filter((value): value is string => typeof value === 'string')
    if (next.length > 0) {
      order = next
      snapshot = order
    }
  } catch {
    /* unreadable: start with an empty viewed order */
  }
}

function persist(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(order))
  } catch {
    /* quota or blocked storage: the in-memory order still applies this session */
  }
}

export const viewOrder = {
  get(): readonly string[] {
    load()
    return snapshot
  },
  subscribe(listener: Listener): () => void {
    load()
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
  /** Move one session to the front (no-op when it is already there). */
  promote(sessionId: string): void {
    load()
    if (order[0] === sessionId) return
    order = [sessionId, ...order.filter(id => id !== sessionId)].slice(0, MAX_ENTRIES)
    persist()
    emit()
  },
  /** Replace the list (a manual drag reorders the viewed block). */
  set(next: readonly string[]): void {
    load()
    const cleaned = [...new Set(next.filter(id => typeof id === 'string' && id !== ''))].slice(0, MAX_ENTRIES)
    if (cleaned.length === order.length && cleaned.every((id, index) => id === order[index])) return
    order = cleaned
    persist()
    emit()
  },
  /** Drop an id that no longer exists (session deleted). */
  forget(sessionId: string): void {
    load()
    if (!order.includes(sessionId)) return
    order = order.filter(id => id !== sessionId)
    persist()
    emit()
  },
}
