import fs from 'node:fs'
const f = 'src/client/map-state.ts'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes('function sessionListStore(')) {
  const anchor = `export function sessionTitle(sessionId: string): string | undefined {`
  if (!t.includes(anchor)) throw new Error('sessionTitle anchor missing')
  t = t.replace(
    anchor,
    `/**
 * \`ctx.sessions.list\` is an observable store in 0.3 and a getter function in older builds.
 * Returns undefined when neither shape is available so callers can fall back.
 */
function sessionListStore(): { getSnapshot: () => { byId?: Record<string, unknown> } } | undefined {
  const services = getServices()
  const raw = (services?.sessions as { list?: unknown } | undefined)?.list
  try {
    const value = typeof raw === 'function' ? (raw as () => unknown)() : raw
    if (value !== null && typeof value === 'object' && typeof (value as { getSnapshot?: unknown }).getSnapshot === 'function') {
      return value as { getSnapshot: () => { byId?: Record<string, unknown> } }
    }
  } catch {
    return undefined
  }
  return undefined
}

${anchor}`,
  )
}

t = t.replace(
  `    const snapshot = services.sessions.list().getSnapshot()
    return snapshot.byId[sessionId]?.displayTitle`,
  `    const snapshot = sessionListStore()?.getSnapshot()
    return (snapshot?.byId?.[sessionId] as { displayTitle?: string } | undefined)?.displayTitle`,
)
t = t.replace(
  `    const snapshot = services.sessions.list().getSnapshot()
    return Object.entries(snapshot.byId)`,
  `    const snapshot = sessionListStore()?.getSnapshot()
    return Object.entries(snapshot?.byId ?? {})`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('map-state 的 sessions.list 读取改为兼容两种形状')
