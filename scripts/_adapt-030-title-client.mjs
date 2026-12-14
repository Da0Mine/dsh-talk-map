import fs from 'node:fs'

// ── 1) 0.3 的会话列表把标题搬进了 projectionsBySession ────────────────────────
{
  const f = 'src/client/map-state.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('export function withDisplayTitles')) {
    t += `
/**
 * DSH 0.3 removed \`displayTitle\` from the session summary: the title now arrives separately in
 * \`SessionListState.projectionsBySession[id].values.title\`. Every surface in this plugin reads
 * \`sessions.byId[id].displayTitle\`, so fill that field in once here instead of touching dozens of
 * call sites. The input object is returned unchanged when nothing needed filling, so
 * \`useSyncExternalStore\` identity checks keep working.
 */
export function withDisplayTitles<T>(state: T): T {
  const list = state as unknown as {
    byId?: Record<string, Record<string, unknown>>
    projectionsBySession?: Record<string, { values?: Record<string, unknown> }>
  }
  if (list === null || typeof list !== 'object' || list.byId === undefined) return state
  const projections = list.projectionsBySession ?? {}
  let changed = false
  const byId: Record<string, Record<string, unknown>> = {}
  for (const [id, row] of Object.entries(list.byId)) {
    const direct = row?.displayTitle
    if (typeof direct === 'string' && direct !== '') {
      byId[id] = row
      continue
    }
    const projected = projections[id]?.values?.title
    if (typeof projected === 'string' && projected !== '') {
      byId[id] = { ...row, displayTitle: projected }
      changed = true
      continue
    }
    byId[id] = row
  }
  return changed ? ({ ...(state as unknown as Record<string, unknown>), byId } as unknown as T) : state
}
`
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('map-state: withDisplayTitles 已加')
}

// ── 2) MapCanvas：快照进来先补齐标题 ──────────────────────────────────────────
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `  const sessions = props.useSessions(state => state)`
  if (!t.includes(before)) throw new Error('useSessions line missing')
  if (!t.includes('withDisplayTitles(sessionsRaw)')) {
    t = t.replace(
      before,
      `  const sessionsRaw = props.useSessions(state => state)
  // 0.3 keeps the title in projectionsBySession; fill byId.displayTitle once so every read works.
  const sessions = useMemo(() => withDisplayTitles(sessionsRaw), [sessionsRaw])`,
    )
    t = t.replace(
      `import { attachServices,`,
      `import { withDisplayTitles } from './map-state.ts'\nimport { attachServices,`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas: 标题补齐已接上')
}

// ── 3) SidebarQueue：同一处补齐 ───────────────────────────────────────────────
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `  const sessions = useSyncExternalStore(
    list === undefined ? NO_SUBSCRIBE : (listener) => list.subscribe(listener),
    list === undefined ? emptySnapshot : () => list.getSnapshot(),
  )`
  if (!t.includes(before)) throw new Error('sidebar snapshot block missing')
  if (!t.includes('withDisplayTitles(sessionsRaw)')) {
    t = t.replace(
      before,
      `  const sessionsRaw = useSyncExternalStore(
    list === undefined ? NO_SUBSCRIBE : (listener) => list.subscribe(listener),
    list === undefined ? emptySnapshot : () => list.getSnapshot(),
  )
  // 0.3: the title lives in projectionsBySession, not on the summary row.
  const sessions = useMemo(() => withDisplayTitles(sessionsRaw), [sessionsRaw])`,
    )
    t = t.replace(
      `import { getServices } from './map-state.ts'`,
      `import { getServices, withDisplayTitles } from './map-state.ts'`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 标题补齐已接上')
}
