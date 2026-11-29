/**
 * One drag order for every queue surface.
 *
 * The map rail and the sidebar queue used to keep separate orders — the rail persisted its own list
 * (`status-rail.order.v1`) while the queue kept a plain state array that reset on every reload.
 * That is why the two lists disagreed and why the order came back different after a restart.
 */
const STORAGE_KEY = 'dsh.talk-map.order.v1'

type Listener = () => void

const listeners = new Set<Listener>()
let order: string[] = []
let loaded = false
/** Identity-stable snapshot object; useSyncExternalStore compares by reference. */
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
    /* unreadable: start with the natural order */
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

export const sharedOrder = {
  get(): readonly string[] {
    load()
    return snapshot
  },
  subscribe(listener: Listener): () => void {
    load()
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
  set(next: readonly string[]): void {
    load()
    order = [...next]
    persist()
    emit()
  },
  /** Functional update; a no-op when the callback returns the same sequence. */
  update(work: (current: readonly string[]) => readonly string[]): void {
    load()
    const next = work(snapshot)
    if (next === snapshot) return
    if (next.length === snapshot.length && next.every((id, index) => id === snapshot[index])) return
    sharedOrder.set(next)
  },
}
