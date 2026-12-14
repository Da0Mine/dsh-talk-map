/**
 * "It finished while the map was up" tracking, plus the "this run was
 * interrupted" note that only exists across a restart.
 *
 * The shell marks a session *unread* only when it finishes while that session is
 * not the main view. Opening the map from a conversation keeps that conversation
 * as the selected session, so a turn that completes behind the map never gets
 * that mark — the card stays plain and the user misses it.
 *
 * So the map keeps its own projection: while the panel is mounted we watch each
 * session's running flag, and a running → idle transition marks it finished.
 * The mark clears when the session runs again, when it starts waiting for the
 * user, or when the user opens it from the map.
 *
 * Both sets are persisted (see state-persist.ts) so a restart does not wipe the
 * green "待查看" lamps — or the "已中断" notes of runs that were cut off.
 */
import { debugLog } from './debug-log.ts'
import { readArchive } from './read-archive.ts'
import type { SessionStatusFact } from './dsh.ts'
import { loadLampState, recordRunningAtShutdown, saveLampState } from './state-persist.ts'

interface SummaryLike {
  readonly running?: boolean
  readonly pendingInteraction?: unknown
  readonly retainedBy?: { readonly mainView?: number }
}

const lastRunning = new Map<string, boolean>()
/**
 * All mutable state lives on globalThis. If the bundle is ever evaluated twice (two module
 * registries, a stale copy still mounted), a module-local Set would give each copy its own
 * store: the menu would mutate one while the panel and the list read the other.
 */
interface ActivitySets {
  finished: Set<string>
  interrupted: Set<string>
  history: Map<string, number>
  manualUnread: Set<string>
  readOverride: Set<string>
  markedEpoch: Map<string, number>
  markedView: Map<string, number>
  viewedAt: Map<string, number>
  /** Viewer at the moment the mark was made; a later return to it clears the mark. */
  markedViewer: Map<string, string | undefined>
  listeners: Set<() => void>
  revision: number
}
const sharedKey = '__talkMapActivitySets'
const globalStore = globalThis as unknown as Record<string, ActivitySets | undefined>
const shared: ActivitySets = globalStore[sharedKey] ?? {
  finished: new Set<string>(),
  interrupted: new Set<string>(),
  history: new Map<string, number>(),
  manualUnread: new Set<string>(),
  readOverride: new Set<string>(),
  markedEpoch: new Map<string, number>(),
  markedView: new Map<string, number>(),
  viewedAt: new Map<string, number>(),
  markedViewer: new Map<string, string | undefined>(),
  listeners: new Set<() => void>(),
  revision: 0,
}
globalStore[sharedKey] = shared
/** Instance tag: printed in the log so two copies would be visible at a glance. */
export const ACTIVITY_INSTANCE = Math.random().toString(36).slice(2, 6)
const finished = shared.finished
/** sessionId → when it finished for the first time. Outlives the 待查看 lamp (「最近的任务」). */
const history = shared.history
let historySnapshot: ReadonlyMap<string, number> = new Map()
const interrupted = shared.interrupted
/** Ids restored from storage: the first observation may clear them (see observe). */
const hydrated = new Set<string>()
/** Marks the user made by hand: they must win over the "main view counts as read" rule. */
const manualUnread = shared.manualUnread
/** Ids the user marked as read while the Host still reports them unread: do not re-import. */
const readOverride = shared.readOverride
/** Set when the panel mounts; the first observation then re-establishes the baseline. */
let needsBaseline = true
/** Bumped every time the map panel mounts: marks carry the epoch they were made in. */
let panelEpoch = 0
const markedEpoch = shared.markedEpoch
/** Last completionUnread we saw per session, to detect a real transition. */
const lastUnread = new Map<string, boolean | undefined>()
/** Monotonic "this conversation was shown" counter, plus the counter of its last unread mark. */
let viewSeq = 0
let lastViewer: string | undefined
const viewedAt = shared.viewedAt
const markedView = shared.markedView
const markedViewer = shared.markedViewer
let snapshot: ReadonlySet<string> = new Set()
/** Last storage failure, surfaced by the debug panel. */
let lastPersistError: string | undefined
/** Bumped on every mutation so subscribers can re-read without relying on set identity. */
let manualSnapshot: ReadonlySet<string> = new Set()
let forcedReadSnapshot: ReadonlySet<string> = new Set()
let interruptedSnapshot: ReadonlySet<string> = new Set()
const listenerSet = shared.listeners

function publish(): void {
  snapshot = new Set(finished)
  manualSnapshot = new Set(manualUnread)
  forcedReadSnapshot = new Set(readOverride)
  historySnapshot = new Map(history)
  interruptedSnapshot = new Set(interrupted)
  shared.revision += 1
  for (const listener of listenerSet) listener()
}

function persist(): void {
  // Never throw: a full quota used to abort the caller before publish(), so a mark existed in
  // memory but every subscriber kept the old snapshot (the mark "did nothing").
  try {
    persistUnsafe()
  } catch (error) {
    lastPersistError = String(error).slice(0, 160)
    // Quota relief: keep only the newest slice of the history and try once more. Without this a
    // full store silently froze every future write (and, before the reorder, every publish too).
    try {
      const newest = [...history.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60)
      history.clear()
      for (const [id, at] of newest) history.set(id, at)
      if (finished.size > 120) {
        const kept = [...finished].slice(-120)
        finished.clear()
        for (const id of kept) finished.add(id)
      }
      persistUnsafe()
      lastPersistError = undefined
    } catch {
      /* still full: stay in memory only */
    }
  }
}

/** Subagent runs are not user tasks and must not accumulate in the persisted store. */
function isSubagentId(sessionId: string): boolean {
  return sessionId.startsWith('mnemon-run') || sessionId.startsWith('subagent-')
}

function persistUnsafe(): void {
  for (const sessionId of [...finished]) if (isSubagentId(sessionId)) finished.delete(sessionId)
  for (const sessionId of [...interrupted]) if (isSubagentId(sessionId)) interrupted.delete(sessionId)
  for (const sessionId of [...history.keys()]) if (isSubagentId(sessionId)) history.delete(sessionId)
  const now = Date.now()
  const finishedRecord: Record<string, number> = {}
  for (const sessionId of finished) finishedRecord[sessionId] = now
  const interruptedRecord: Record<string, number> = {}
  for (const sessionId of interrupted) interruptedRecord[sessionId] = now
  saveLampState({ finished: finishedRecord, interrupted: interruptedRecord, history: Object.fromEntries(history) })
}

function hydrate(): void {
  const stored = loadLampState()
  for (const sessionId of Object.keys(stored.finished)) {
    finished.add(sessionId)
    hydrated.add(sessionId)
  }
  for (const [sessionId, at] of Object.entries(stored.history ?? {})) history.set(sessionId, at)
  for (const sessionId of Object.keys(stored.interrupted)) {
    interrupted.add(sessionId)
    hydrated.add(sessionId)
  }
  // Drop subagent ids carried over from older builds before they reach any snapshot: they are not
  // user tasks and they were what pushed the store into quota errors.
  let cleaned = false
  for (const sessionId of [...finished]) if (isSubagentId(sessionId)) { finished.delete(sessionId); cleaned = true }
  for (const sessionId of [...interrupted]) if (isSubagentId(sessionId)) { interrupted.delete(sessionId); cleaned = true }
  for (const sessionId of [...history.keys()]) if (isSubagentId(sessionId)) { history.delete(sessionId); cleaned = true }
  if (cleaned) debugLog('cleaned subagent leftovers')
  // The snapshots — not the sets — are what the components read, so publish them
  // or the restored marks stay invisible until something else changes.
  publish()
  // Deliberately no persist() here: writing storage during module evaluation can throw in the
  // host's early boot and take the whole plugin entry down with it. The next real mutation saves,
  // and persistUnsafe() prunes the same ids anyway.
  if (cleaned) debugLog('cleaned subagent leftovers (unsaved)')
}

try {
  hydrate()
} catch (error) {
  // Never let a broken stored state stop the plugin from activating.
  debugLog('hydrate failed: ' + String(error).slice(0, 120))
}

/**
 * The status snapshot is a Map in older builds and a plain record in DSH 0.3; both must work,
 * because `status.keys()` on a record throws "keys is not a function".
 */
export function toStatusMap(input: unknown): ReadonlyMap<string, SessionStatusFact> {
  if (input instanceof Map) return input as ReadonlyMap<string, SessionStatusFact>
  if (input !== null && typeof input === 'object') {
    const candidate = input as { keys?: unknown; get?: unknown }
    if (typeof candidate.keys === 'function' && typeof candidate.get === 'function') {
      return input as ReadonlyMap<string, SessionStatusFact>
    }
    const out = new Map<string, SessionStatusFact>()
    for (const key of Object.keys(input as Record<string, unknown>)) {
      const value = (input as Record<string, unknown>)[key]
      if (value !== undefined && value !== null) out.set(key, value as SessionStatusFact)
    }
    return out
  }
  return new Map()
}

export const sessionActivity = {
  /** Sessions the map believes "finished, unread" (drives the green lamp). */
  getSnapshot(): ReadonlySet<string> {
    return snapshot
  },
  /** Every session that has finished at least once (persisted): the feed for「最近的任务」. */
  history(): ReadonlyMap<string, number> {
    return historySnapshot
  },
  /** Sessions whose run was cut off by a restart ("已中断"). */
  getInterrupted(): ReadonlySet<string> {
    return interruptedSnapshot
  },
  subscribe(listener: () => void): () => void {
    listenerSet.add(listener)
    return () => { listenerSet.delete(listener) }
  },
  /** Ids the user explicitly marked read: the rails must not show a lamp for them. */
  forcedReadSnapshot(): ReadonlySet<string> {
    return forcedReadSnapshot
  },
  /** Monotonic counter: subscribers read the sets directly after it changes. */
  revision(): number {
    return shared.revision
  },
  /** Storage failure text for the debug panel (undefined when everything is fine). */
  lastError(): string | undefined {
    return lastPersistError
  },
  /** Subscribable view of the hand-made marks (the rails pass it to lampOf). */
  manualSnapshot(): ReadonlySet<string> {
    return manualSnapshot
  },
  /** True only for marks the user made from the menu (not host-derived lamps). */
  isManualUnread(sessionId: string): boolean {
    return manualUnread.has(sessionId)
  },
  isFinished(sessionId: string): boolean {
    return finished.has(sessionId)
  },
  isInterrupted(sessionId: string): boolean {
    return interrupted.has(sessionId)
  },
  /**
   * Feed one observation of the live status map. Only a transition observed
   * while the map is mounted counts, so a session that finished while the map
   * was closed keeps whatever the shell decided for it.
   */
  /**
   * The map panel (re)mounts: the next observation is a BASELINE, not a
   * transition. Without this, a run that finished while the panel was closed
   * looked like "was running, now idle" and produced a false 待查看 lamp — the
   * mark must only exist for completions that happen while the map is up.
   */
  beginPanelSession(): void {
    needsBaseline = true
    panelEpoch += 1
  },
  observe(
    statusInput: ReadonlyMap<string, SessionStatusFact> | Readonly<Record<string, SessionStatusFact>> | undefined,
    summaries: Readonly<Record<string, SummaryLike>>,
    options?: { onlyBackground?: boolean },
  ): void {
    let changed = false
    const status = toStatusMap(statusInput)
    const ids = new Set<string>([...status.keys(), ...Object.keys(summaries)])
    if (needsBaseline) {
      needsBaseline = false
      for (const sessionId of ids) {
        const fact = status.get(sessionId)
        const row = summaries[sessionId]
        lastRunning.set(sessionId, fact?.running === true || row?.running === true)
      }
      return
    }
    for (const sessionId of ids) {
      const fact = status.get(sessionId)
      const row = summaries[sessionId]
      const running = fact?.running === true || row?.running === true
      const blocked = (fact !== undefined && fact.pendingInteraction !== undefined)
        || row?.pendingInteraction !== undefined
      const wasRunning = lastRunning.get(sessionId)
      lastRunning.set(sessionId, running)
      if (running || blocked) {
        if (finished.has(sessionId) || manualUnread.has(sessionId)) {
          debugLog(`release run/blocked ${sessionId.slice(0, 10)}`)
        }
        readOverride.delete(sessionId)
        // A new run (or a question) supersedes both marks.
        if (finished.delete(sessionId)) changed = true
        if (interrupted.delete(sessionId)) changed = true
        hydrated.delete(sessionId)
        continue
      }
      // A turn that ends while you are looking at that very conversation needs no lamp; the
      // always-on observer (the sidebar queue) passes onlyBackground so it never marks it.
      // Back to 任务中: it leaves「最近的任务」and the next completion must be read again.
      if (running === true) readArchive.forget(sessionId)
      const onScreen = (row?.retainedBy?.mainView ?? 0) > 0
      // Completion history is unconditional: a turn that ends in the conversation you are looking
      // at gets no lamp (you already saw it), but it is still a finished task and belongs in
      // 「最近的任务」instead of vanishing from every list.
      // Subagent runs (dsh-mnemon delegates a lot of them) are not user tasks: keeping them in
      // the history is what made them show up in「最近的任务」after a restart.
      const subagent = row?.origin === 'subagent'
      if (!subagent && wasRunning === true && !history.has(sessionId)) {
        history.set(sessionId, Date.now())
        changed = true
      }
      if (wasRunning === true && !finished.has(sessionId) && !(options?.onlyBackground === true && onScreen)) {
        finished.add(sessionId)
        markedEpoch.set(sessionId, panelEpoch)
        changed = true
      }
      // Restored marks are NOT dropped just because the session is retained by the main view:
      // a restart reopens the previous sessions as main view, and that rule wiped every unread
      // lamp on every start. They are released by the two paths below, or by acknowledge().
      // Two ways a mark can be released, and only two:
      //  1. the shell flips completionUnread from true to false — somebody read
      //     it (notification, sidebar, anywhere not this map);
      //  2. you left the map and came back, and the session is now the one on
      //     screen (markedEpoch < panelEpoch) — you were looking at it. Main-view
      //     retention alone is NOT enough: while the map is open the session you
      //     came from stays "main view" even though the map is covering it.
      const unread = fact?.completionUnread
      const previousUnread = lastUnread.get(sessionId)
      if (typeof unread === 'boolean') lastUnread.set(sessionId, unread)
      // The shell flags a completion as unread whenever the session was not on screen — that
      // mark is NOT persisted by the host, so a restart lost every lamp for sessions the user
      // had not opened yet. Import it into our own store so it survives.
      if (unread === true && !finished.has(sessionId) && !readOverride.has(sessionId)) {
        finished.add(sessionId)
        markedEpoch.set(sessionId, panelEpoch)
        changed = true
      }
      if (finished.has(sessionId)) {
        // Released by real reading only: the Host flipped unread→read, the map was reopened onto
        // it, or the user marked it read. A plain "it is on screen again" must NOT clear it — that
        // rule wiped the mark the instant it was made for the conversation being viewed.
        // Same for the Host's own flag: while a hand-made mark is present it is authoritative.
        const readElsewhere = !manualUnread.has(sessionId)
          && previousUnread === true && unread === false
        // A hand-made mark is released only by opening the conversation again or by marking it
        // read — never by "the map was reopened while it happened to be the main view", which is
        // exactly the state you are in when you mark the conversation you are looking at.
        const cameBackToIt = !manualUnread.has(sessionId)
          && (row?.retainedBy?.mainView ?? 0) > 0
          && (markedEpoch.get(sessionId) ?? panelEpoch) < panelEpoch
        if (readElsewhere || cameBackToIt) {
          debugLog(`release ${readElsewhere ? 'readElsewhere' : 'cameBackToIt'} ${sessionId.slice(0, 10)}`)
          finished.delete(sessionId)
          manualUnread.delete(sessionId)
          markedEpoch.delete(sessionId)
          markedView.delete(sessionId)
          changed = true
        }
      }
    }
    if (changed) {
      persist()
      publish()
    }
  },
  /**
   * "Mark as unread" from the context menu: the exact state the map computes when
   * a run finishes unwatched, and cleared the same way (open the conversation).
   */
  markFinished(sessionId: string): void {
    hydrated.delete(sessionId)
    manualUnread.add(sessionId)
    // "Unread" also means "not read yet": drop the read record, otherwise the queue keeps hiding
    // the row (it skips a done lamp for sessions that were already opened) and the mark looks
    // like it did nothing.
    readArchive.forget(sessionId)
    finished.add(sessionId)
    // Valid for the current view only: the next time this conversation is shown again the mark is
    // released (see observe), which is the lazy behaviour the menu promises.
    markedEpoch.set(sessionId, panelEpoch)
    markedViewer.set(sessionId, lastViewer)
    markedView.set(sessionId, viewSeq)
    if ((viewedAt.get(sessionId) ?? 0) < viewSeq) viewedAt.set(sessionId, viewSeq)
    publish()
    persist()
  },
  /**
   * Lazy viewing bookkeeping. "Marking as unread while you are looking at it" must survive until you
   * actually look at it again — leaving and coming back, or opening and closing the map. Every rail
   * reports the conversation it is showing; a mark older than the latest view of that id is cleared.
   */
  markViewing(sessionId: string | undefined): void {
    if (sessionId === undefined) return
    // Only an actual change of the conversation counts. The rails re-report the same id on many
    // renders; bumping on every report released a freshly made mark within a frame.
    if (sessionId === lastViewer) return
    // Coming back to a conversation that was marked unread while it *was* the viewer means you
    // have now looked at it again: release the mark. Marks made while nothing was on screen (map
    // closed, no viewer) are not covered by this rule.
    if (sessionId !== undefined && manualUnread.has(sessionId) && markedViewer.get(sessionId) === sessionId) {
      debugLog('release cameBackToIt ' + sessionId.slice(0, 10))
      manualUnread.delete(sessionId)
      finished.delete(sessionId)
      markedEpoch.delete(sessionId)
      markedView.delete(sessionId)
      markedViewer.delete(sessionId)
      publish()
    }
    lastViewer = sessionId
    viewSeq += 1
    viewedAt.set(sessionId, viewSeq)
    // No publish(): nothing renders from this, and notifying every subscriber on each view
    // made the rails re-render in a loop (cards stopped appearing at all).
  },
  /** The user is looking at it now: stop advertising it as unread/interrupted. */
  acknowledge(sessionId: string): void {
    // Order matters: hadOverride must be read BEFORE adding, otherwise the publish that tells
    // the rails about the override never fires and the lamp stays on screen.
    if (finished.has(sessionId) || manualUnread.has(sessionId)) {
      debugLog(`release acknowledge ${sessionId.slice(0, 10)}`)
    }
    const hadOverride = !readOverride.has(sessionId)
    readArchive.mark(sessionId)
    readOverride.add(sessionId)
    hydrated.delete(sessionId)
    const removedFinished = finished.delete(sessionId)
    manualUnread.delete(sessionId)
    const removedInterrupted = interrupted.delete(sessionId)
    if (removedFinished || removedInterrupted || hadOverride) {
      publish()
      persist()
    }
  },
  /** The session is gone (deleted / archived): drop both records. */
  forget(sessionId: string): void {
    // A hand-made mark is the user's own statement and survives anything except acknowledge():
    // forget() is called by the sidebar's card click and by session removal, and both used to
    // silently wipe a mark made a moment earlier.
    if (manualUnread.has(sessionId)) {
      debugLog(`keep forget ${sessionId.slice(0, 10)}`)
      return
    }
    if (finished.has(sessionId)) readArchive.mark(sessionId)
    lastRunning.delete(sessionId)
    hydrated.delete(sessionId)
    manualUnread.delete(sessionId)
    if (finished.has(sessionId) || manualUnread.has(sessionId)) {
      debugLog(`release forget ${sessionId.slice(0, 10)}`)
    }
    const removed = finished.delete(sessionId) || interrupted.delete(sessionId)
    if (removed) {
      persist()
      publish()
    }
  },
  /**
   * Called from `beforeunload`: everything still running is a run that will be
   * cut off, so the next start can say so.
   */
  recordShutdown(status: ReadonlyMap<string, SessionStatusFact>, summaries: Readonly<Record<string, SummaryLike>>): void {
    const running: string[] = []
    for (const [sessionId, fact] of status) if (fact.running === true) running.push(sessionId)
    for (const [sessionId, row] of Object.entries(summaries)) if (row.running === true) running.push(sessionId)
    if (running.length === 0) return
    for (const sessionId of running) interrupted.add(sessionId)
    recordRunningAtShutdown(running)
    publish()
  },
}

// Test-only introspection: the offline harness cannot otherwise see why a mark survives.
// Guarded by the same ?queue=1 flag the harness page uses.
if (typeof window !== 'undefined' && new URLSearchParams(location.search).has('queue')) {
  ;(window as unknown as Record<string, unknown>).__activity = {
    finished,
    manualUnread,
    readOverride,
    lastUnread,
    lastRunning,
  }
}
