import { Component, type ReactNode } from 'react'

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
