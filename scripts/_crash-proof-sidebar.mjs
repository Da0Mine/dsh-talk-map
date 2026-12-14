import fs from 'node:fs'

// 1) 客户端出错边界：任何插件渲染抛错只吞掉自己，别把宿主的侧边栏一起带走
fs.writeFileSync('src/client/ErrorBoundary.tsx', `import { Component, type ReactNode } from 'react'

/**
 * Last line of defence: a throw inside this plugin's slot occupant must not unmount the host's
 * sidebar (that is exactly what happened on DSH 0.3: one bad read in the queue took the whole
 * left column down). Renders nothing and logs once instead.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; label?: string }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  componentDidCatch(error: unknown): void {
    console.error('[dsh-talk-map] render failed:', this.props.label ?? '', error)
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children
  }
}
`, 'utf8')
console.log('ErrorBoundary.tsx 已写')

// 2) 侧栏队列：订阅改成「尽量订阅、坏了也不抛」的钩子
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')

  const hook = `
/**
 * Read an unknown store without letting a shape change crash the render: older builds expose a
 * function, 0.3 exposes an object, some expose neither. Subscribes when possible, returns the
 * fallback otherwise. Unlike useSyncExternalStore it can never loop on an unstable snapshot.
 */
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
`

  if (!t.includes('function useObserved(')) {
    const anchor = `export function SidebarQueue(): React.JSX.Element | null {`
    if (!t.includes(anchor)) throw new Error('SidebarQueue anchor missing')
    t = t.replace(anchor, hook + '\n' + anchor)
  }

  const before = `  const list = services?.sessions.list
  const sessionsRaw = useSyncExternalStore(
    list === undefined ? NO_SUBSCRIBE : (listener) => list.subscribe(listener),
    list === undefined ? emptySnapshot : () => list.getSnapshot(),
  )`
  if (!t.includes(before)) throw new Error('sessions block missing')
  t = t.replace(before, `  const sessionsRaw = useObserved(services?.sessions?.list, emptySnapshot as unknown)`)

  const statusBefore = `  const statusById = useSyncExternalStore(
    statusStore === undefined ? NO_SUBSCRIBE : (listener) => statusStore.subscribe(listener),
    statusStore === undefined ? emptyStatus : () => statusStore.getSnapshot(),
  )`
  if (!t.includes(statusBefore)) throw new Error('status block missing')
  t = t.replace(statusBefore, `  const statusById = useObserved(statusStore, emptyStatus as unknown)`)

  const wsBefore = `  const workspaceState = useSyncExternalStore(
    workspaceStore?.subscribe === undefined ? NO_SUBSCRIBE : (listener) => workspaceStore.subscribe!(listener),
    workspaceStore?.getSnapshot === undefined ? emptyWorkspaces : () => workspaceStore.getSnapshot!(),
  )`
  if (!t.includes(wsBefore)) throw new Error('workspace block missing')
  t = t.replace(wsBefore, `  const workspaceState = useObserved(workspaceStore, emptyWorkspaces() as unknown)`)

  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 订阅改 useObserved')
}

// 3) 按钮组件：队列包进错误边界，按钮本身留在外面
{
  const f = 'src/client/MapToggleButton.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('<ErrorBoundary')) {
    t = t.replace(`{wide ? <SidebarQueue /> : null}`, `{wide ? <ErrorBoundary label="sidebar queue"><SidebarQueue /></ErrorBoundary> : null}`)
    t = t.replace(`import { SidebarQueue } from './SidebarQueue.tsx'`, `import { ErrorBoundary } from './ErrorBoundary.tsx'\nimport { SidebarQueue } from './SidebarQueue.tsx'`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapToggleButton: 队列加错误边界')
}
