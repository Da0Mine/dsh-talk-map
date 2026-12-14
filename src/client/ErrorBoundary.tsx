import { Component, type ReactNode } from 'react'

/**
 * Last line of defence: a throw inside this plugin's slot occupant must not unmount the host's
 * sidebar (that is exactly what happened on DSH 0.3: one bad read in the queue took the whole
 * left column down). Renders nothing and logs once instead.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; label?: string }, { failed: boolean; message: string }> {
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
}
