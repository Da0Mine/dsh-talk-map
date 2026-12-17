import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// 1) the status fact carries completionFailed in 0.3 (ui-session-status)
{
  const f = 'src/client/dsh.ts'
  let t = read(f)
  t = t.replace(
    `  /** Ran to completion while it was not the main view and has not been opened since. */
  readonly completionUnread?: boolean`,
    `  /** Ran to completion while it was not the main view and has not been opened since. */
  readonly completionUnread?: boolean
  /** The latest unread completion ended with an execution error the Host observed (0.3). */
  readonly completionFailed?: boolean`,
  )
  write(f, t)
}

// 2) map lamp: a failed unread completion is an error, not a green "done"
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  const before = `    if (status?.running === true || summary?.running === true) return 'running'
    // Either the shell noticed it (the session was not on screen) or the map did
    // (the session you came from stays "main view", so the shell stays quiet).
    if (forcedReadIds.has(sessionId)) return undefined
    if (status?.completionUnread === true || finishedById.has(sessionId)) return 'done'`
  if (!t.includes(before)) throw new Error('MapCanvas glowOf block not found')
  t = t.replace(before, `    if (status?.running === true || summary?.running === true) return 'running'
    // 0.3 tracks WHETHER the unread completion failed (ui-session-status). Without this the card
    // fell through to the local "running → idle" mark and showed the green 待读 lamp for a turn
    // that actually errored (e.g. "本轮运行失败 upstream stream aborted").
    if (status?.completionFailed === true) return 'error'
    // Either the shell noticed it (the session was not on screen) or the map did
    // (the session you came from stays "main view", so the shell stays quiet).
    if (forcedReadIds.has(sessionId)) return undefined
    if (status?.completionUnread === true || finishedById.has(sessionId)) return 'done'`)
  write(f, t)
}

// 3) sidebar queue lamp: same rule
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  const before = `  if (status?.running === true || summary?.running === true) return 'running'
  if (forcedRead?.has(sessionId) === true) return undefined`
  if (!t.includes(before)) throw new Error('lampOf block not found')
  t = t.replace(before, `  if (status?.running === true || summary?.running === true) return 'running'
  // 0.3: an unread completion that ended in an execution error is flagged here by the Host.
  if (status?.completionFailed === true) return 'error'
  if (forcedRead?.has(sessionId) === true) return undefined`)
  write(f, t)
}

// 4) SidebarQueue: take the slot's standard useSessionStatus prop (official read of the status table)
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  const sig = `export function SidebarQueue(): React.JSX.Element | null {`
  if (!t.includes(sig)) throw new Error('SidebarQueue signature not found')
  t = t.replace(sig, `/** Passed down from the footer slot: the standard status table hook (GlobalStandardProps). */
export interface SidebarQueueProps {
  useSessionStatus?: (selector: (snapshot: unknown) => unknown) => unknown
}

const NO_STATUS_HOOK = (): undefined => undefined

export function SidebarQueue(props: SidebarQueueProps = {}): React.JSX.Element | null {`)
  const before = `  const statusRaw = useSyncExternalStore(
    typeof status?.subscribe === 'function' ? (listener) => status.subscribe!(listener) : NO_SUBSCRIBE,
    typeof status?.getSnapshot === 'function' ? () => status.getSnapshot!() : () => emptyStatus,
  )`
  if (!t.includes(before)) throw new Error('status store read not found')
  t = t.replace(before, `  const storeStatus = useSyncExternalStore(
    typeof status?.subscribe === 'function' ? (listener) => status.subscribe!(listener) : NO_SUBSCRIBE,
    typeof status?.getSnapshot === 'function' ? () => status.getSnapshot!() : () => emptyStatus,
  )
  // 0.3: the plugin cannot inject uiSession, so the store read above is empty in the shipped app.
  // The footer slot hands every action component the standard \`useSessionStatus\` hook — that is the
  // same table the map panel reads, and it carries completionFailed.
  const useStatus = typeof props.useSessionStatus === 'function' ? props.useSessionStatus : NO_STATUS_HOOK
  const hookStatus = useStatus((snapshot: unknown) => snapshot)
  const statusRaw = hookStatus !== undefined && hookStatus !== null ? hookStatus : storeStatus`)
  write(f, t)
}

// 5) footer button: forward the standard prop
{
  const f = 'src/client/MapToggleButton.tsx'
  let t = read(f)
  const before = `      {wide ? <ErrorBoundary label="sidebar queue"><SidebarQueue /></ErrorBoundary> : null}`
  if (!t.includes(before)) throw new Error('SidebarQueue render site not found')
  t = t.replace(before, `      {wide ? (
        <ErrorBoundary label="sidebar queue">
          <SidebarQueue useSessionStatus={(props as unknown as { useSessionStatus?: (selector: (snapshot: unknown) => unknown) => unknown }).useSessionStatus} />
        </ErrorBoundary>
      ) : null}`)
  write(f, t)
}
