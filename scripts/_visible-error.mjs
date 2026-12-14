import fs from 'node:fs'
const f = 'src/client/ErrorBoundary.tsx'
let t = fs.readFileSync(f, 'utf8')

// 光 log 到 console 没用（agent 读不到），把错误显示在侧栏里，让用户一眼能截图给我。
t = t.replace(
  `export class ErrorBoundary extends Component<{ children: ReactNode; label?: string }, { failed: boolean }> {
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
}`,
  `export class ErrorBoundary extends Component<{ children: ReactNode; label?: string }, { failed: boolean; message: string }> {
  state = { failed: false, message: '' }

  static getDerivedStateFromError(error: unknown): { failed: boolean; message: string } {
    const value = error as { message?: string } | undefined
    return { failed: true, message: typeof value?.message === 'string' ? value.message : String(error) }
  }

  componentDidCatch(error: unknown): void {
    console.error('[dsh-talk-map] render failed:', this.props.label ?? '', error)
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children
    // Visible on purpose: the renderer console is unreachable from the agent side, so the failure
    // has to be readable in the UI (and screenshotable) rather than swallowed.
    return (
      <div
        style={{
          margin: '4px 2px',
          padding: '4px 6px',
          border: '1px solid rgba(255,120,120,0.5)',
          borderRadius: 6,
          color: '#ff9b9b',
          font: '11px/1.4 ui-monospace, monospace',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          maxHeight: 120,
          overflow: 'auto',
        }}
      >
        {('[talk-map] ' + (this.props.label ?? '') + ' 渲染失败：' + this.state.message).slice(0, 300)}
      </div>
    )
  }
}`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('ErrorBoundary 改为可见错误')
