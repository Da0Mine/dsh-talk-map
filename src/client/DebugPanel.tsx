/**
 * Temporary diagnostic overlay for the sidebar queue: prints the resolved viewer, the three sets
 * the lamp depends on, every row's lamp and a log of who touched the store.
 * Removed once the unread marking is confirmed in the live app.
 */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { debugLines, debugSubscribe, debugTick } from './debug-log.ts'
import { t } from './i18n.ts'
import { ACTIVITY_INSTANCE, sessionActivity } from './session-activity.ts'


export function DebugPanel(props: {
  viewing: string | undefined
  rows: readonly { sessionId: string; lamp?: string }[]
  recent: readonly { sessionId: string; lamp?: string }[]
}): React.JSX.Element {
  useSyncExternalStore(debugSubscribe, debugTick)
  // Subscribe to a counter, then read the sets directly: set-identity based subscriptions were
  // suspected of keeping a stale snapshot (the panel showed manual(0) while the store had it).
  useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)
  const finished = sessionActivity.getSnapshot()
  const manual = sessionActivity.manualSnapshot()
  const forced = sessionActivity.forcedReadSnapshot()
  const [copied, setCopied] = useState(false)

  const text = [
    `build: ${t('global.searchPlaceholder')}`,
    `instance: ${ACTIVITY_INSTANCE}`,
    `viewing: ${props.viewing ?? 'none'}`,
    `finished(${finished.size}): ${[...finished].map(id => id.slice(0, 10)).join(' ') || '-'}`,
    `manual(${manual.size}): ${[...manual].map(id => id.slice(0, 10)).join(' ') || '-'}`,
    `forcedRead(${forced.size}): ${[...forced].map(id => id.slice(0, 10)).join(' ') || '-'}`,
    `storageError: ${sessionActivity.lastError() ?? '-'}`,
    `rows(${props.rows.length}):`,
    ...props.rows.map(row => `  ${row.sessionId.slice(0, 10)} → ${row.lamp ?? 'no-lamp'}`),
    `recent(${props.recent.length}):`,
    ...props.recent.slice(0, 12).map(row => `  ${row.sessionId.slice(0, 10)} → ${row.lamp ?? 'no-lamp'}`),
    '--- log ---',
    ...debugLines().slice(-24),
  ].join('\n')


  return (
    <div
      data-talkmap-debug="1"
      style={{
        position: 'fixed',
        right: 12,
        bottom: 12,
        zIndex: 9999,
        width: 380,
        maxHeight: '60vh',
        overflow: 'auto',
        padding: '8px 10px',
        borderRadius: 8,
        border: '1px solid rgba(255,255,255,0.16)',
        background: 'rgba(16,17,20,0.94)',
        color: '#d8dae0',
        font: '10.5px/1.45 ui-monospace, Consolas, monospace',
        whiteSpace: 'pre-wrap',
        pointerEvents: 'auto',
      }}
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
        <button
          type="button"
          onClick={() => { void navigator.clipboard?.writeText(text)?.then(() => { setCopied(true) }) }}
          style={{ font: 'inherit', padding: '2px 8px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: 'inherit', cursor: 'pointer' }}
        >
          {copied ? '已复制' : '复制'}
        </button>
        <span style={{ opacity: 0.6 }}>队列调试 · 只读</span>
      </div>
      {text}
    </div>
  )
}

