/**
 * Rename one conversation from the map.
 *
 * Deliberately our own small dialog instead of the shell's: the shell drives its
 * rename dialog from a client service the map cannot reach, and the official
 * channel for the mutation itself is the `sessionController.rename` RPC
 * ("Rename one Session after explicitly resuming it"), which the connection
 * client exposes as `api.sessions.rename`.
 */
import { useEffect, useRef, useState } from 'react'
import { mapUi } from './map-state.ts'
import { renameSessionTitle, renameWorkspaceTitle } from './renames.ts'
import { t } from './i18n.ts'
import styles from './talk-map.module.css'

export interface RenameTarget {
  /** Which kind of thing the menu asked to rename. */
  kind: 'session' | 'workspace'
  id: string
  title: string
}

export interface RenameDialogProps {
  target: RenameTarget
  onDone: (title: string | null) => void
}

export function RenameDialog(props: RenameDialogProps): React.JSX.Element {
  const [value, setValue] = useState(props.target.title)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  // Mount-only: keep the latest onDone without re-running the effect on every render.
  // Depending on `props` re-focused and re-selected the input after EVERY keystroke,
  // so typing overwrote what you had already written.
  const onDoneRef = useRef(props.onDone)
  onDoneRef.current = props.onDone

  useEffect(() => {
    const release = mapUi.claimEscape('rename-dialog')
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      onDoneRef.current(null)
    }
    window.addEventListener('keydown', onKeyDown, { capture: true })
    // Select-all exactly once, on open: that is the "type to replace the old name"
    // affordance. Doing it per render broke ordinary appending.
    inputRef.current?.focus()
    inputRef.current?.select()
    return () => {
      release()
      window.removeEventListener('keydown', onKeyDown, { capture: true })
    }
  }, [])

  const submit = async (): Promise<void> => {
    const title = value.trim()
    if (title === '' || busy) return
    if (title === props.target.title) {
      props.onDone(null)
      return
    }
    setBusy(true)
    setError(null)
    try {
      // 0.3: the shipped UI renames through the retained session reference
      // (sessions.using(…) → binding.session.rename) and workspaces.rename(…) — not the old
      // connection.rpc channel, which no plugin-facing service carries any more.
      if (props.target.kind === 'workspace') {
        await renameWorkspaceTitle(props.target.id, title)
      } else {
        await renameSessionTitle(props.target.id, title)
      }
      props.onDone(title)
    } catch (cause) {
      console.error('[dsh-talk-map] rename failed:', cause)
      const message = cause instanceof Error ? cause.message : ''
      setError(message === '' ? t('rename.failed') : message)
      setBusy(false)
    }
  }

  return (
    <div className={styles['renameBackdrop']} onClick={() => { props.onDone(null) }}>
      <div
        className={styles['renameDialog']}
        onClick={(event) => { event.stopPropagation() }}
        role="dialog"
        aria-label={t('rename.title')}
      >
        <div className={styles['renameHeading']}>{t('rename.title')}</div>
        <input
          ref={inputRef}
          className={styles['renameInput']}
          value={value}
          maxLength={120}
          placeholder={t('rename.placeholder')}
          onChange={(event) => { setValue(event.target.value) }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            void submit()
          }}
        />
        {error !== null ? <div className={styles['renameError']}>{error}</div> : null}
        <div className={styles['renameActions']}>
          <button type="button" className={styles['renameButton']} onClick={() => { props.onDone(null) }}>
            {t('rename.cancel')}
          </button>
          <button
            type="button"
            className={`${styles['renameButton']} ${styles['renamePrimary']}`}
            disabled={busy || value.trim() === ''}
            onClick={() => { void submit() }}
          >
            {busy ? t('rename.saving') : t('rename.confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
