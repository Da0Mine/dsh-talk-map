import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  const before = `/** Passed down from the footer slot: the standard status table hook (GlobalStandardProps). */
export interface SidebarQueueProps {
  useSessionStatus?: (selector: (snapshot: unknown) => unknown) => unknown
}

const NO_STATUS_HOOK = (): undefined => undefined

export function SidebarQueue(props: SidebarQueueProps = {}): React.JSX.Element | null {`
  if (!t.includes(before)) throw new Error('SidebarQueue props block not found')
  t = t.replace(before, `export function SidebarQueue(): React.JSX.Element | null {`)
  const hookBlock = `  // 0.3: the plugin cannot inject uiSession, so the store read above is empty in the shipped app.
  // The footer slot hands every action component the standard \`useSessionStatus\` hook — that is the
  // same table the map panel reads, and it carries completionFailed.
  const useStatus = typeof props.useSessionStatus === 'function' ? props.useSessionStatus : NO_STATUS_HOOK
  const hookStatus = useStatus((snapshot: unknown) => snapshot)
  const statusRaw = hookStatus !== undefined && hookStatus !== null ? hookStatus : storeStatus`
  if (!t.includes(hookBlock)) throw new Error('hook block not found')
  t = t.replace(hookBlock, `  // 0.8.99: read the status table through the injected uiSession service only. 0.8.97 additionally
  // called the slot's useSessionStatus hook here; that extra hook call is the only thing that
  // changed in this component between the version whose drag worked and the one where it stopped.
  const statusRaw = storeStatus`)
  write(f, t)
}

{
  const f = 'src/client/MapToggleButton.tsx'
  let t = read(f)
  const before = `      {wide ? (
        <ErrorBoundary label="sidebar queue">
          <SidebarQueue useSessionStatus={(props as unknown as { useSessionStatus?: (selector: (snapshot: unknown) => unknown) => unknown }).useSessionStatus} />
        </ErrorBoundary>
      ) : null}`
  if (!t.includes(before)) throw new Error('toggle button queue block not found')
  t = t.replace(before, `      {wide ? <ErrorBoundary label="sidebar queue"><SidebarQueue /></ErrorBoundary> : null}`)
  write(f, t)
}
