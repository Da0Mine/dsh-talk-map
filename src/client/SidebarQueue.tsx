/**
 * The map's status rail, mirrored inside the native DSH sidebar.
 *
 * Same content as the rail: ONLY the cards that currently carry a lamp (running / waiting /
 * done / error), same card markup, same chips — never "every card on the board".
 *
 * Data is read client-side (the footer action slot only receives `wide`):
 *   cards  → canvas store (inbox board)
 *   status → sessions service summary (running / pendingInteraction / completed) plus the
 *            plugin's own alert + activity stores, i.e. the same inputs `glowOf` uses on
 *            the map (the panel-only `useSessionStatus` hook is not reachable here).
 */
import { sharedOrder } from './shared-order.ts'
import { viewOrder } from './view-order.ts'
import { computeRecentTasks } from './recent-tasks.ts'
import { readArchive } from './read-archive.ts'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { talkMapApi } from './api.ts'
import { canvas, INBOX_BOARD_ID } from './canvas-store.ts'
import { readDraftTexts } from './draft-watch.ts'
import type { SessionListState, SessionStatusFact, SessionSummary } from './dsh.ts'
import { activeLocale, subscribeLocale, t } from './i18n.ts'
import { closeMapPanel, currentSessionId, getServices, lastOpenedSession, openSessionInUi, withDisplayTitles } from './map-state.ts'
import type { CardGlow } from './SessionCard.tsx'
import { LAMP_CHIP, LAMP_CLASS, relativeTime } from './SessionCard.tsx'
import { sortQueueRows } from './queue-order.ts'
import { MAX_RECENT_TASKS, RECENT_PAGE_SIZE } from './StatusRail.tsx'
import { PinMark } from './PinMark.tsx'
import { isPinnedSession, localPins } from './pins.ts'
import { useReorder } from './reorder.ts'
import { RailCardMenu, type RailMenuTarget } from './rail-menu.tsx'
import { readPreviewTexts } from './preview-cache.ts'
import { debugLog } from './debug-log.ts'
import { sessionActivity, toStatusMap } from './session-activity.ts'
import { sidebarCardWidth } from './sidebar-metrics.ts'
import { sessionAlerts } from './session-alerts.ts'
import styles from './talk-map.module.css'

const EMPTY_SESSIONS: SessionListState = { ids: [], byId: {} }
const EMPTY_STATUS: ReadonlyMap<string, SessionStatusFact> = new Map()
const NO_SUBSCRIBE = (): (() => void) => () => {}
const emptySnapshot = (): SessionListState => EMPTY_SESSIONS
const emptyStatus = (): ReadonlyMap<string, SessionStatusFact> => EMPTY_STATUS
/** Remembered queue height in px (the handle drags it; clamped on use). */
const HEIGHT_KEY = 'dsh.talk-map.queueHeight'
const MIN_HEIGHT = 76

function clampHeight(value: number): number {
  const ceiling = Math.max(MIN_HEIGHT, Math.round(window.innerHeight * 0.7))
  return Math.min(ceiling, Math.max(MIN_HEIGHT, value))
}

function storedHeight(): number | undefined {
  try {
    const raw = window.localStorage.getItem(HEIGHT_KEY)
    if (raw === null || raw === '') return undefined
    const value = Number(raw)
    return Number.isFinite(value) ? clampHeight(value) : undefined
  } catch {
    return undefined
  }
}

/** How many cards get a body preview (the Host reads one session surface each). */
const PREVIEW_LIMIT = 14
/** Reads are expensive (one session surface each): ask for a few, then the next pass. */
const PREVIEW_PAGE = 3
/** Wait for the shell to hydrate titles before spending surface reads. */
const PREVIEW_START_DELAY_MS = 5000

/** The rail's lamp rules, over sources a sidebar action can actually read. */
/**
 * The rail's lamp rules, verbatim. `status` is the same uiSession.sessionStatus snapshot the
 * map panel reads through its `useSessionStatus` prop, so both rails agree — deriving "done"
 * from the session summary instead made this side miss "waiting to be read" cards.
 */
function lampOf(
  sessionId: string,
  status: SessionStatusFact | undefined,
  summary: SessionSummary | undefined,
  alerts: ReadonlySet<string>,
  finished: ReadonlyMap<string, unknown>,
  /** Marks the user made from the menu: they outrank the "main view counts as read" rule. */
  manual?: ReadonlySet<string>,
  /** Ids the user explicitly marked read: never show a lamp for them. */
  forcedRead?: ReadonlySet<string>,
): CardGlow | undefined {
  if (alerts.has(sessionId)) return 'error'
  if (status?.pendingInteraction !== undefined) return 'waiting'
  if (status?.running === true || summary?.running === true) return 'running'
  // 0.3: an unread completion that ended in an execution error is flagged here by the Host.
  if (status?.completionFailed === true) return 'error'
  if (forcedRead?.has(sessionId) === true) return undefined
  if (manual?.has(sessionId) === true) return 'done'
  // A session that is currently the main view has been read — the Host reconciles this
  // asynchronously, so honour the same rule here instead of keeping a stale lamp.
  const isMain = (summary?.retainedBy?.mainView ?? 0) > 0
  if (!isMain && (status?.completionUnread === true || finished.has(sessionId))) return 'done'
  return undefined
}


/**
 * Read an unknown store without letting a shape change crash the render: older builds expose a
 * function, 0.3 exposes an object, some expose neither. Subscribes when possible, returns the
 * fallback otherwise. Unlike useSyncExternalStore it can never loop on an unstable snapshot.
 */
/** Older builds expose `sessions.list` as a getter function; 0.3 exposes the store itself. */
/** services.ctx.get can throw in this DSH version; read it defensively. */
function safeGet(services: unknown, name: string): unknown {
  try {
    const getter = (services as { ctx?: { get?: (key: string) => unknown } } | undefined)?.ctx?.get
    return typeof getter === 'function' ? getter(name) : undefined
  } catch {
    return undefined
  }
}

/** cordis defers the inject check to the property read, so even a successful `get` can throw here. */
function safeProp(value: unknown, key: string): unknown {
  try {
    return (value as Record<string, unknown> | undefined)?.[key]
  } catch {
    return undefined
  }
}

function normalizeStore(store: unknown): unknown {
  if (typeof store !== 'function') return store
  try {
    const value = (store as () => unknown)()
    return value === undefined || value === null ? undefined : value
  } catch {
    return undefined
  }
}

function useObserved<T>(store: unknown, fallback: T): T {
  const [value, setValue] = useState<T>(() => {
    try {
      const snapshot = (store as { getSnapshot?: () => T } | undefined)?.getSnapshot
      return typeof snapshot === 'function' ? snapshot.call(store) : fallback
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    const subscribe = (store as { subscribe?: (listener: () => void) => unknown } | undefined)?.subscribe
    if (typeof subscribe !== 'function') return undefined
    const read = (): void => {
      try {
        const snapshot = (store as { getSnapshot?: () => T }).getSnapshot
        if (typeof snapshot === 'function') setValue(snapshot.call(store) as T)
      } catch {
        // Keep the last good value.
      }
    }
    let dispose: unknown
    try {
      dispose = subscribe.call(store, read)
    } catch {
      return undefined
    }
    return () => {
      try {
        if (typeof dispose === 'function') (dispose as () => void)()
      } catch {
        // nothing to do
      }
    }
  }, [store])
  return value
}

export function SidebarQueue(): React.JSX.Element | null {
  const canvasState = useSyncExternalStore(canvas.subscribe, canvas.get)
  const services = getServices()
  const list = normalizeStore(services?.sessions?.list) as { subscribe?: (l: () => void) => () => void; getSnapshot?: () => SessionListState } | undefined
  const sessionsRaw = useSyncExternalStore(
    typeof list?.subscribe === 'function' ? (listener) => list.subscribe!(listener) : NO_SUBSCRIBE,
    typeof list?.getSnapshot === 'function' ? () => list.getSnapshot!() : emptySnapshot,
  )
  // 0.3: the title lives in projectionsBySession, not on the summary row.
  const sessions = useMemo(() => withDisplayTitles(sessionsRaw), [sessionsRaw])
  // uiSession.sessionStatus: the exact store behind the panel's useSessionStatus hook.
  const statusStore = safeProp(safeGet(services, 'uiSession'), 'sessionStatus') as
    | { getSnapshot(): ReadonlyMap<string, SessionStatusFact>; subscribe(l: () => void): () => void }
    | undefined
  const status = normalizeStore(statusStore) as { subscribe?: (l: () => void) => () => void; getSnapshot?: () => ReadonlyMap<string, SessionStatusFact> } | undefined
  const storeStatus = useSyncExternalStore(
    typeof status?.subscribe === 'function' ? (listener) => status.subscribe!(listener) : NO_SUBSCRIBE,
    typeof status?.getSnapshot === 'function' ? () => status.getSnapshot!() : () => emptyStatus,
  )
  // 0.8.99: read the status table through the injected uiSession service only. 0.8.97 additionally
  // called the slot's useSessionStatus hook here; that extra hook call is the only thing that
  // changed in this component between the version whose drag worked and the one where it stopped.
  const statusRaw = storeStatus
  // 0.3 hands back a record; every consumer below calls .get().
  const statusById = useMemo(() => toStatusMap(statusRaw), [statusRaw])
  // ctx.workspaces is a ClientWorkspaceModel at runtime (subscribe + getSnapshot); our
  // type only declares the two methods we call elsewhere, so probe it defensively.
  const workspaceStore = services?.workspaces as unknown as {
    getSnapshot?: () => { archivedSessionIds?: readonly string[] }
    subscribe?: (listener: () => void) => () => void
  } | undefined
  const EMPTY_WORKSPACES: { archivedSessionIds?: readonly string[] } = {}
const emptyWorkspaces = (): { archivedSessionIds?: readonly string[] } => EMPTY_WORKSPACES
  const ws = normalizeStore(workspaceStore) as { subscribe?: (l: () => void) => () => void; getSnapshot?: () => { archivedSessionIds?: readonly string[] } } | undefined
  const workspaceState = useSyncExternalStore(
    typeof ws?.subscribe === 'function' ? (listener) => ws.subscribe!(listener) : NO_SUBSCRIBE,
    typeof ws?.getSnapshot === 'function' ? () => ws.getSnapshot!() : emptyWorkspaces,
  )
  const archivedSessionIds = useMemo(
    () => new Set(workspaceState.archivedSessionIds ?? []),
    [workspaceState],
  )
  const alerts = useSyncExternalStore(sessionAlerts.subscribe, sessionAlerts.getSnapshot)
  useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)
  const finished = sessionActivity.getSnapshot()
  const locale = useSyncExternalStore(subscribeLocale, activeLocale, activeLocale)
  const [drafts, setDrafts] = useState<Record<string, string>>(() => readDraftTexts())
  const [previews, setPreviews] = useState<Record<string, string>>(readPreviewTexts)
  // Manual height: undefined = fit the cards, a number = what the user dragged to.
  const [height, setHeight] = useState<number | undefined>(() => storedHeight())
  const drag = useRef<{ startY: number; startHeight: number } | null>(null)
  // Sessions the user just opened from here. The Host clears "unread" only after the shell
  // reports the session as the main view, so without this the card lingers for a while.
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set())
  /** Manual order for the queue rows (inside each priority bucket) and for the recent strip. */
  // Same persisted order the map rail uses, so both surfaces list the same sequence.
  const queueOrder = useSyncExternalStore(sharedOrder.subscribe, sharedOrder.get) as string[]
  const viewedOrder = useSyncExternalStore(viewOrder.subscribe, viewOrder.get) as string[]
  const setQueueOrder = sharedOrder.update
  const [recentOrder, setRecentOrder] = useState<string[]>([])
  /** Mirrors the map rail: five visible, +5 per 「查看更多」 or bottom wheel. */
  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE)
  /** Scrolled into 「最近的任务」: the sticky header names that section instead of the queue. */
  const [atRecent, setAtRecent] = useState(false)
  const recentHeadRef = useRef<HTMLDivElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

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
  }, [])
  const moreRef = useRef({ hasMore: false, loadMore: () => {} })
  const [menu, setMenu] = useState<RailMenuTarget | null>(null)
  const localPinSet = useSyncExternalStore(localPins.subscribe, () => localPins.get())
  useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)
  const manualUnread = sessionActivity.manualSnapshot()
  useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)
  const forcedRead = sessionActivity.forcedReadSnapshot()
  /** Latest session feed for the 500 ms viewing-session poll (timers cannot close over state). */
  const sessionsRef = useRef(sessions)
  sessionsRef.current = sessions
  /**
   * sessionId → when we last asked. Reads cost a whole session surface each, and a running
   * session's updatedAt changes constantly; keying on the stamp meant re-reading forever.
   */
  const askedRef = useRef<Map<string, number>>(new Map())
  const [previewAllowed, setPreviewAllowed] = useState(false)
  const PREVIEW_REFRESH_MS = 25000

  useEffect(() => {
    const timer = setInterval(() => {
      // A hidden window does not need the scan; the store is tiny but so is the fix.
      if (typeof document !== 'undefined' && document.hidden) return
      setDrafts(readDraftTexts())
    }, 1500)
    return () => { clearInterval(timer) }
  }, [])

  const onGripDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    event.preventDefault()
    const block = event.currentTarget.parentElement
    const current = block === null ? MIN_HEIGHT : block.getBoundingClientRect().height
    drag.current = { startY: event.clientY, startHeight: current }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onGripMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    const active = drag.current
    if (active === null) return
    // The block is anchored to the bottom, so dragging UP must make it taller.
    setHeight(clampHeight(active.startHeight + (active.startY - event.clientY)))
  }

  const onGripUp = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (drag.current === null) return
    drag.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
    try {
      if (height === undefined) window.localStorage.removeItem(HEIGHT_KEY)
      else window.localStorage.setItem(HEIGHT_KEY, String(Math.round(height)))
    } catch { /* storage refused: the drag still applies for this session */ }
  }

  // The queue board lives in the sidebar and is therefore always mounted: observing the status
  // store here is what gives a conversation finished while the map is closed its 待查看 lamp.
  useEffect(() => {
    sessionActivity.observe(statusById, sessions.byId, { onlyBackground: true })
  }, [statusById, sessions])

  useEffect(() => {
    for (const sessionId of finished) {
      const summary = sessions.byId[sessionId]
      if ((summary?.retainedBy?.mainView ?? 0) > 0) sessionActivity.forget(sessionId)
    }
  }, [finished, sessions])

  useEffect(() => {
    if (opened.size === 0) return
    const stale = [...opened].filter((sessionId) => {
      const summary = sessions.byId[sessionId]
      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished, manualUnread, forcedRead)
      return lamp !== 'done'
    })
    if (stale.length === 0) return
    setOpened((current) => {
      const next = new Set(current)
      for (const id of stale) next.delete(id)
      return next
    })
  }, [opened, sessions, statusById, alerts, finished])

  const pinnedSessions = useMemo(() => new Set((workspaceState as { pinnedSessionIds?: readonly string[] }).pinnedSessionIds ?? []), [workspaceState])
  // Lamped sessions, exactly like the rail — but keyed off the session list, so a
  // conversation that just started shows up without the map panel ever being opened.
  const rows = useMemo(() => {
    // Existing card per session, kept only so the map can focus the right card.
    const cardBySession = new Map<string, string>()
    for (const [cardId, card] of Object.entries(canvasState.cards)) {
      if (card.boardId === INBOX_BOARD_ID) cardBySession.set(card.sessionId, cardId)
    }
    const out: { cardId: string; sessionId: string; title: string; lamp?: CardGlow; draft?: boolean; draftText?: string; updatedAt?: number }[] = []
    for (const sessionId of sessions.ids) {
      const summary = sessions.byId[sessionId]
      if (summary === undefined) continue
      // Same eligibility rules the map uses for placing a card.
      if (summary.blank === true) continue
      if (summary.origin === 'subagent') continue
      if (archivedSessionIds.has(sessionId)) continue
      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished, manualUnread, forcedRead)
      // Draft-only rows join at the lowest priority (after every lamped row).
      const draftText = drafts[sessionId]
      const hasDraft = draftText !== undefined && draftText.trim() !== ''
      if (lamp === undefined && !hasDraft) continue
      if (lamp === 'done' && opened.has(sessionId) && manualUnread?.has(sessionId) !== true) continue
      const draftOnly = lamp === undefined
      const manual = queueOrder.indexOf(sessionId)
      out.push({
        cardId: cardBySession.get(sessionId) ?? sessionId,
        sessionId,
        ...(manual >= 0 ? { manualIndex: manual } : {}),
        ...(isPinnedSession(localPinSet, sessionId) ? { pinned: true } : {}),
        title: summary.displayTitle ?? sessionId,
        ...(draftOnly ? { draft: true } : { lamp }),
      ...(hasDraft ? { draft: true } : {}),
        ...(draftText !== undefined ? { draftText } : {}),
        ...(summary.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),
      })
    }
    // Rows the user marked by hand appear no matter what lampOf or the "already opened" rule
    // says: that pair is why marking a card you were looking at did nothing at all.
    for (const sessionId of manualUnread) {
      if (out.some(row => row.sessionId === sessionId)) continue
      const summary = sessions.byId[sessionId]
      if (summary === undefined) continue
      if (summary.origin === 'subagent') continue
      if (archivedSessionIds.has(sessionId)) continue
      out.push({
        cardId: cardBySession.get(sessionId) ?? sessionId,
        sessionId,
        lamp: 'done',
        title: summary.displayTitle ?? sessionId,
        ...(summary.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),
      })
    }

    // Priority first, then the user's drag position inside that priority — the same rule the map
    // rail uses. Letting the manual order win outright made a card that just started running keep
    // its old slot, i.e. sink below drafts until something forced a re-sort.
    return sortQueueRows(out)
  }, [canvasState.cards, sessions, statusById, alerts, finished, manualUnread, forcedRead, drafts, opened, archivedSessionIds, queueOrder, pinnedSessions, localPinSet])

  /** Same idea as the rail: the three most recent sessions with nothing to report. */
  const finishHistory = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.history())
  const readMarks = useSyncExternalStore(readArchive.subscribe, () => readArchive.get())
  // Same rule as the map rail: main-view retention first, currentSessionId() as the fallback.
  // Same expression as the map rail, and re-evaluated on a timer: the sidebar does not re-render
  // when you merely switch conversations, so a memo keyed on the session list went stale and the
  // promotion looked dead outside the map.
  const [activeSession, setActiveSession] = useState<string | undefined>(() => currentSessionId() ?? lastOpenedSession())
  useEffect(() => {
    const resolve = (): string | undefined => {
      // Order matters and `lastOpenedSession()` must NOT be first: the map writes it only while it
      // is open, so after closing the map it froze — which is exactly why the 查看中 chip stayed on
      // the first card you opened. `currentSessionId()` is the same signal the map rail trusts.
      const direct = currentSessionId()
      if (direct !== undefined) return direct
      for (const [sessionId, summary] of Object.entries(sessionsRef.current.byId)) {
        if ((summary?.retainedBy?.mainView ?? 0) > 0) return sessionId
      }
      return lastOpenedSession()
    }
    const tick = (): void => {
      setActiveSession(previous => {
        const next = resolve()
        return next === previous ? previous : next
      })
    }
    tick()
    const timer = setInterval(tick, 500)
    return () => { clearInterval(timer) }
  }, [])
  // Report the viewed conversation so a mark made from this menu is released only when the
  // conversation is shown again (leaving and coming back, or opening/closing the map).
  useEffect(() => { sessionActivity.markViewing(activeSession) }, [activeSession])
  // Viewing a card promotes it for good: it keeps the front slot, and viewing the next card
  // pushes it down by one instead of restoring its old place.
  useEffect(() => { if (activeSession !== undefined) viewOrder.promote(activeSession) }, [activeSession])
  // Same computation as the map rail — one source, so the two lists cannot disagree.
  /**
   * Viewed conversations stay at the front, most recently viewed first; the rest keep the
   * priority/drag order. This replaces the old "float to the top only while on screen" rule.
   */
  const rowsWithViewing = useMemo(() => {
    if (viewedOrder.length === 0) return rows
    const rank = new Map(viewedOrder.map((sessionId, index) => [sessionId, index]))
    const viewed = rows
      .filter(row => rank.has(row.sessionId))
      .sort((a, b) => (rank.get(a.sessionId) ?? 0) - (rank.get(b.sessionId) ?? 0))
    if (viewed.length === 0) return rows
    return [...viewed, ...rows.filter(row => !rank.has(row.sessionId))]
  }, [rows, viewedOrder])

  const recentRows = useMemo(() => {
    const boardCards = Object.entries(canvasState.cards)
      .filter(([, card]) => (card as { boardId?: string }).boardId === 'inbox')
      .map(([cardId, card]) => ({ cardId, sessionId: card.sessionId }))
    return computeRecentTasks({
      cards: boardCards,
    listed: new Set(rows.map(row => row.sessionId)),
    history: finishHistory,
    readMarks,
    title: sessionId => sessions.byId[sessionId]?.displayTitle
      ?? Object.values(canvasState.cards).find(card => card.sessionId === sessionId)?.title
     
      ?? sessionId,
    updatedAt: sessionId => sessions.byId[sessionId]?.updatedAt,
    preview: sessionId => previews[sessionId],
    limit: MAX_RECENT_TASKS,
    manualOrder: [...viewedOrder, ...queueOrder],
    sessionIds: sessions.ids,
    isHidden: sessionId => {
      const summary = sessions.byId[sessionId]
      if (summary === undefined) return false
      if (summary.origin === 'subagent') return true
      if (summary.blank === true) return true
      return archivedSessionIds.has(sessionId)
    },
    promotedList: viewedOrder
      .filter(sessionId => {
        if (sessionId === activeSession) return false
        if (rows.some(row => row.sessionId === sessionId)) return false
        const summary = sessions.byId[sessionId]
        if (summary === undefined) return false
        if (summary.origin === 'subagent' || summary.blank === true) return false
        return !archivedSessionIds.has(sessionId)
      })
      .map(sessionId => {
        const pair = Object.entries(canvasState.cards).find(([, card]) => card.sessionId === sessionId)
        const summary = sessions.byId[sessionId]
        return {
          cardId: pair?.[0] ?? sessionId,
          sessionId,
          title: summary?.displayTitle ?? pair?.[1].title ?? sessionId,
          stamp: summary?.updatedAt ?? 0,
          ...(summary?.updatedAt !== undefined ? { updatedAt: summary.updatedAt } : {}),
          ...(previews[sessionId] !== undefined ? { preview: previews[sessionId] } : {}),
        }
      }),
    promoted: activeSession === undefined
      ? undefined
      : {
          cardId: Object.entries(canvasState.cards).find(([, card]) => card.sessionId === activeSession)?.[0] ?? activeSession,
          sessionId: activeSession,
          title: sessions.byId[activeSession]?.displayTitle
            ?? Object.values(canvasState.cards).find(card => card.sessionId === activeSession)?.title
            ?? activeSession,
          stamp: sessions.byId[activeSession]?.updatedAt ?? 0,
          ...(sessions.byId[activeSession]?.updatedAt !== undefined ? { updatedAt: sessions.byId[activeSession]!.updatedAt } : {}),
        },
  }).map(entry => ({ sessionId: entry.sessionId, cardId: entry.cardId, title: entry.title, ...(entry.updatedAt !== undefined ? { updatedAt: entry.updatedAt } : {}) }))
  }, [canvasState.cards, rows, sessions, finishHistory, readMarks, previews, archivedSessionIds, activeSession, viewedOrder, queueOrder])
  // Same pager as the map rail: at the bottom, one more wheel tick loads five more.
  useEffect(() => {
    const list = listRef.current
    if (list === null) return
    const onWheel = (event: WheelEvent): void => {
      if (event.deltaY <= 0) return
      const atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 2
      if (!atBottom || !moreRef.current.hasMore) return
      event.preventDefault()
      moreRef.current.loadMore()
    }
    const onScroll = (): void => {
      const head = recentHeadRef.current
      if (head === null) { setAtRecent(false); return }
      setAtRecent(head.getBoundingClientRect().top <= list.getBoundingClientRect().top + 8)
    }
    onScroll()
    list.addEventListener('scroll', onScroll, { passive: true })
    list.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      list.removeEventListener('wheel', onWheel)
      list.removeEventListener('scroll', onScroll)
    }
  }, [])


  // The displayed order (viewed block first), not the raw bucket order: the drag geometry and
  // the committed sequence must be the list the user actually sees.
  const queueIds = rowsWithViewing.map(row => row.sessionId)
  // No bucket restriction here: the queue is a flat list and the user expects 让位 in both
  // directions, including across priorities.
  // sharedOrder.update takes an updater, not a sequence: passing the array straight through
  // threw "work is not a function" inside the drop handler (the reorder silently did nothing).
  const queueDrag = useReorder(queueIds, next => {
    setQueueOrder(() => next)
    // Dragging inside the viewed block reorders that block; dragging a viewed card below an
    // unviewed one drops it out of the block (so the drag is not silently undone).
    const viewed = new Set(viewedOrder)
    const prefix: string[] = []
    for (const id of next) {
      if (!viewed.has(id)) break
      prefix.push(id)
    }
    viewOrder.set(prefix)
  })

  const recentIds = recentRows.map(row => row.sessionId)
  useEffect(() => {
    setRecentOrder(current => {
      const kept = current.filter(id => recentIds.includes(id))
      const added = recentIds.filter(id => !kept.includes(id))
      // New arrivals go on TOP: this list is ordered by "last read", so appending them at the
      // end was exactly why a task you just looked at sank to the bottom.
      const next = [...added, ...kept]
      return next.length === current.length && next.every((id, index) => id === current[index]) ? current : next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentIds.join('|')])
  // Shared order only (see the map rail).
  const recentRowsOrdered = recentRows
  const pinnedExtraRows = useMemo(() => recentRowsOrdered
    .filter(row => isPinnedSession(localPinSet, row.sessionId))
    .map(row => ({
      cardId: row.cardId,
      sessionId: row.sessionId,
      title: row.title,
      ...(row.updatedAt !== undefined ? { updatedAt: row.updatedAt, stamp: row.updatedAt } : {}),
      pinned: true,
    })), [recentRowsOrdered, localPinSet])
  const unpinnedRecentRows = recentRowsOrdered.filter(row => !isPinnedSession(localPinSet, row.sessionId))
  const visibleRecentRows = unpinnedRecentRows.slice(0, recentLimit)
  const hasMoreRecent = unpinnedRecentRows.length > visibleRecentRows.length
  moreRef.current = {
    hasMore: hasMoreRecent,
    loadMore: () => { setRecentLimit(current => current + RECENT_PAGE_SIZE) },
  }
  const recentRenderedIds = recentRowsOrdered.map(row => row.sessionId)
  const recentDrag = useReorder(recentRenderedIds, next => {
    sharedOrder.set(next.map(cardId => recentRows.find(row => row.cardId === cardId)?.sessionId ?? cardId))
  })

  // Card bodies: unsent draft first, else the user's last message (one batched Host call).
  useEffect(() => {
    const timer = setTimeout(() => { setPreviewAllowed(true) }, PREVIEW_START_DELAY_MS)
    return () => { clearTimeout(timer) }
  }, [])

  useEffect(() => {
    if (!previewAllowed) return
    // Queue rows and recent rows get their own budgets: slicing the concatenation meant the
    // recent cards were the first thing dropped, which is why they showed no text at all.
    const pick = (list: readonly { sessionId: string; updatedAt?: number }[], cap: number): { id: string; stamp: number }[] =>
      list
        .slice(0, cap)
        .map(row => ({ id: row.sessionId, stamp: row.updatedAt ?? 0 }))
        .filter(item => (Date.now() - (askedRef.current.get(item.id) ?? 0)) > PREVIEW_REFRESH_MS)
    const wanted = [...pick(rows, PREVIEW_PAGE), ...pick(recentRows, PREVIEW_PAGE)].slice(0, PREVIEW_PAGE * 2)
    if (wanted.length === 0) return
    for (const item of wanted) askedRef.current.set(item.id, Date.now())
    void talkMapApi.lastUserMessages(wanted)
      .then((page) => {
        setPreviews((current) => {
          const next = { ...current }
          for (const [id, text] of Object.entries(page.texts)) {
            if (typeof text === 'string' && text.trim() !== '') next[id] = text
          }
          return next
        })
      })
      .catch(() => { for (const item of wanted) askedRef.current.delete(item.id) })
  }, [rows, recentRows, previewAllowed])

  // The board stays mounted even with nothing queued: hiding it made the whole section vanish
  // from the sidebar, which read as a bug rather than as "no tasks".

  return (
    <div
      className={styles['sidebarQueue']}
      lang={locale}
      data-talkmap-queue-root="1"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'hidden',
        flex: '1 1 auto',
        ...(height === undefined ? { maxHeight: '46vh' } : { height: `${height}px`, maxHeight: '70vh' }),
      }}
    >
      <div
        className={styles['queueGrip']}
        role="separator"
        aria-orientation="horizontal"
        title={t('statusRail.resize')}
        onPointerDown={onGripDown}
        onPointerMove={onGripMove}
        onPointerUp={onGripUp}
        onPointerCancel={onGripUp}
        onDoubleClick={() => {
          setHeight(undefined)
          try { window.localStorage.removeItem(HEIGHT_KEY) } catch { /* ignore */ }
        }}
      >
        <span className={styles['queueGripBar']} />
      </div>
      {menu !== null
        ? <RailCardMenu target={menu} onClose={() => { setMenu(null) }} />
        : null}
      <div className={styles['sidebarQueueHead']}>
        <span className={styles['sidebarQueueHeadText']}>{atRecent ? t('statusRail.recent') : t('statusRail.title')}</span>
        <span className={styles['sidebarQueueCount']}>{atRecent ? unpinnedRecentRows.length : rows.length}</span>
      </div>
      <div
        ref={listRef}
        className={styles['sidebarQueueList']}
        role="list"
        style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '10px 16px 12px', overscrollBehavior: 'contain' }}
      >
        {rows.length === 0
          ? <div className={styles['sidebarQueueEmpty']}>{t('statusRail.empty')}</div>
          : null}
        {pinnedExtraRows.map((row) => {
          // Pinned recent sessions rendered with the queue row look (and the pin mark).
          return (
            <div
              key={`pin-${row.sessionId}`}
              className={`${styles[`card`] ?? ''} ${styles[`statusRailCard`] ?? ''} ${styles[`sidebarQueueCard`] ?? ''}`}
              style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', flex: 'none', alignSelf: 'stretch' }}
              onClick={() => { openSessionInUi(row.sessionId); setOpened(current => new Set([...current, row.sessionId])) }}
              onContextMenu={(event) => {
                event.preventDefault()
                setMenu({ sessionId: row.sessionId, title: row.title, pinned: isPinnedSession(localPinSet, row.sessionId), unread: row.lamp === 'done', x: event.clientX, y: event.clientY })
              }}
            >
              <div className={styles[`cardTop`]}>
                <PinMark />
                <span className={styles[`cardTitle`]}>{row.title}</span>
              </div>
              {(previews[row.sessionId] ?? '').trim() !== ''
                ? <div className={styles[`cardSummary`]}>{previews[row.sessionId]}</div>
                : null}
              <div className={styles[`cardFooter`]}>
                <span className={styles[`cardTime`]}>{relativeTime(row.updatedAt)}</span>
              </div>
            </div>
          )
        })}
        {rowsWithViewing.map((row) => {
          // Unsent text wins (it is what the card is about), otherwise the last message.
          const draftText = row.draftText
          const body = draftText !== undefined && draftText.trim() !== ''
            ? draftText
            : previews[row.sessionId]
          const chip = row.lamp === undefined ? undefined : LAMP_CHIP[row.lamp]
          return (
            <div
              key={row.cardId}
              ref={element => { queueDrag.register(row.sessionId, element) }}
              draggable
              onDragStart={event => { queueDrag.beginHtml(event, row.sessionId) }}
              onDragOver={queueDrag.overHtml}
              onDrop={queueDrag.dropHtml}
              onDragEnd={queueDrag.endHtml}
              onContextMenu={(event) => {
                event.preventDefault()
                setMenu({
                  sessionId: row.sessionId,
                  title: row.title,
                  pinned: isPinnedSession(localPinSet, row.sessionId) || pinnedSessions.has(row.sessionId),
                  unread: row.lamp === 'done',
                  x: event.clientX,
                  y: event.clientY,
                })
              }}
              className={`${styles['card']} ${row.lamp === undefined ? '' : styles[LAMP_CLASS[row.lamp]] ?? ''} ${styles['statusRailCard']} ${styles['sidebarQueueCard']}`}
              style={{
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
                flex: 'none',
                alignSelf: 'stretch',
                touchAction: 'none',
                transform: `translateY(${queueDrag.draggingId === row.sessionId ? queueDrag.offsetY : queueDrag.shiftOf(row.sessionId) + queueDrag.flipOf(row.sessionId)}px)`,
                transition: queueDrag.draggingId === row.sessionId || queueDrag.flipping ? 'none' : 'transform 150ms ease',
                ...(queueDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)' } : {}),
              }}
              data-talkmap-queue={row.sessionId}
              data-lamp={row.lamp ?? 'draft'}
              title={row.title}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (queueDrag.shouldIgnoreClick()) return
                // Drop this plugin's own "finished, unread" mark immediately: it is only
                // ever cleared when the map panel remounts, which is why the card used to
                // linger until the map was opened.
                sessionActivity.acknowledge(row.sessionId)
                setOpened((current) => new Set(current).add(row.sessionId))
                closeMapPanel()
                openSessionInUi(row.sessionId)
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                sessionActivity.acknowledge(row.sessionId)
                setOpened((current) => new Set(current).add(row.sessionId))
                closeMapPanel()
                openSessionInUi(row.sessionId)
              }}
            >
              {row.sessionId === activeSession
                ? <span className={styles['cardReticle']} aria-hidden="true"><i /><i /><i /><i /></span>
                : null}
              <div className={styles['cardTop']}>
                <>
        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}
        <span className={styles['cardTitle']}>{row.title}</span>
      </>
              </div>
              {body !== undefined && body.trim() !== ''
                ? <div className={styles['cardSummary']}>{body}</div>
                : null}
              <div className={styles['cardFooter']}>
                <span className={styles['cardTime']}>{relativeTime(row.updatedAt)}</span>
                                {/* Draft first, then the status chip: they can both be true. */}
                                {row.draft === true
                                  ? <span className={`${styles['cardChip']} ${styles['cardChipDraft']}`}>{t('card.draft')}</span>
                                  : null}
                                {row.lamp === undefined
                                  ? null
                                  : (
                                    <span className={`${styles['cardChip']} ${styles[LAMP_CHIP[row.lamp].className]}`}>
                                      {LAMP_CHIP[row.lamp].dot ? <span className={styles['runningDot']} /> : null}
                                      {t(LAMP_CHIP[row.lamp].key)}
                                    </span>
                                  )}
              </div>
            </div>
          )
        })}
        {recentRows.length > 0
          ? (
            <>
              <div ref={recentHeadRef} className={styles['sidebarQueueRecentHead']}>{t('statusRail.recent')}</div>
              {visibleRecentRows.map((row) => (
                <div
                  key={'recent-' + row.sessionId}
                  ref={element => { recentDrag.register(row.sessionId, element) }}
                  draggable
            onDragStart={event => { recentDrag.beginHtml(event, row.sessionId) }}
            onDragOver={recentDrag.overHtml}
            onDrop={recentDrag.dropHtml}
            onDragEnd={recentDrag.endHtml}
                  className={`${styles['card']} ${styles['statusRailCard']} ${styles['sidebarQueueCard']}`}
                  style={{
                    width: '100%',
                    maxWidth: '100%',
                    boxSizing: 'border-box',
                    flex: 'none',
                    alignSelf: 'stretch',
                    touchAction: 'none',
                    transform: `translateY(${recentDrag.draggingId === row.sessionId ? recentDrag.offsetY : recentDrag.shiftOf(row.sessionId) + recentDrag.flipOf(row.sessionId)}px)`,
                    transition: recentDrag.draggingId === row.sessionId || recentDrag.flipping ? 'none' : 'transform 150ms ease',
                    ...(recentDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)' } : {}),
                  }}
                  data-talkmap-queue-recent={row.sessionId}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    setMenu({
                      sessionId: row.sessionId,
                      title: row.title,
                      pinned: isPinnedSession(localPinSet, row.sessionId) || pinnedSessions.has(row.sessionId),
                      unread: row.lamp === 'done',
                      x: event.clientX,
                      y: event.clientY,
                    })
                  }}
                  title={row.title}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (recentDrag.shouldIgnoreClick()) return
                    // The menu closed on pointerdown; its click lands here. Do not wipe the mark.
                    sessionActivity.acknowledge(row.sessionId)
                    setOpened((current) => new Set(current).add(row.sessionId))
                    openSessionInUi(row.sessionId)
                    closeMapPanel()
                  }}
                >
                  {row.sessionId === activeSession
                    ? <span className={styles['cardReticle']} aria-hidden="true"><i /><i /><i /><i /></span>
                    : null}
                  <div className={styles['cardTop']}>
                    <>
        {isPinnedSession(localPinSet, row.sessionId) ? <PinMark /> : null}
        <span className={styles['cardTitle']}>{row.title}</span>
      </>
                  </div>
                  {(previews[row.sessionId] ?? '').trim() !== ''
                    ? <div className={styles['cardSummary']}>{previews[row.sessionId]}</div>
                    : null}
                  <div className={styles['cardFooter']}>
                    <span className={styles['cardTime']}>{relativeTime(row.updatedAt)}</span>
                  </div>
                </div>
              ))}
              {hasMoreRecent
                ? (
                    <button
                      type="button"
                      className={styles['sidebarQueueMore']}
                      onClick={() => { setRecentLimit(current => current + RECENT_PAGE_SIZE) }}
                    >
                      {t('statusRail.more')}
                    </button>
                  )
                : null}
            </>
          )
          : null}
      </div>
    </div>
  )
}
