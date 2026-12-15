import fs from 'node:fs'

const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => fs.writeFileSync(f, t, 'utf8')

// 1) RenameDialog
{
  const f = 'src/client/RenameDialog.tsx'
  let t = read(f)
  t = t.replace(
    `export interface RenameTarget {
  sessionId: string
  title: string
}`,
    `export interface RenameTarget {
  /** Which kind of thing the menu asked to rename. */
  kind: 'session' | 'workspace'
  id: string
  title: string
}`,
  )
  t = t.replace(
    `import { connectionService, mapUi } from './map-state.ts'`,
    `import { mapUi } from './map-state.ts'
import { renameSessionTitle, renameWorkspaceTitle } from './renames.ts'`,
  )
  const start = t.indexOf('    try {\n      // The real channel:')
  const end = t.indexOf('      props.onDone(title)\n    } catch (cause) {')
  if (start < 0 || end < 0) throw new Error('RenameDialog submit block not found')
  t = t.slice(0, start) + `    try {
      // 0.3: the shipped UI renames through the retained session reference
      // (sessions.using(…) → binding.session.rename) and workspaces.rename(…) — not the old
      // connection.rpc channel, which no plugin-facing service carries any more.
      if (props.target.kind === 'workspace') {
        await renameWorkspaceTitle(props.target.id, title)
      } else {
        await renameSessionTitle(props.target.id, title)
      }
` + t.slice(end)
  write(f, t)
  console.log('RenameDialog 改为官方通道')
}

// 2) rail-menu
{
  const f = 'src/client/rail-menu.tsx'
  let t = read(f)
  const before = `    run(async () => {
      await callRpc('session/rename', { sessionId: props.target.sessionId, title })
    })`
  if (!t.includes(before)) throw new Error('rail-menu rename block not found')
  t = t.replace(before, `    run(async () => {
      await renameSessionTitle(props.target.sessionId, title)
    })`)
  if (!t.includes('callRpc(')) t = t.replace(`import { callRpc } from './rpc.ts'\n`, '')
  if (!t.includes("from './renames.ts'")) {
    t = t.replace(
      `import { localPins } from './pins.ts'`,
      `import { localPins } from './pins.ts'
import { renameSessionTitle } from './renames.ts'`,
    )
  }
  write(f, t)
  console.log('rail-menu 重命名改为官方通道')
}

// 3) session-actions: pin / archive via workspaces
{
  const f = 'src/client/session-actions.ts'
  let t = read(f)
  if (!t.includes("from './dsh.ts'")) {
    t = t.replace(
      `import { uiWorkspaceService } from './map-state.ts'`,
      `import type { WorkspacesService } from './dsh.ts'
import { getServices, uiWorkspaceService } from './map-state.ts'`,
    )
  }
  t = t.replace(
    `export async function archiveSessions(sessionIds: readonly string[]): Promise<number> {
  const ui = uiWorkspaceService()`,
    `export async function archiveSessions(sessionIds: readonly string[]): Promise<number> {
  // 0.3: ctx.workspaces.archiveSession is the service that owns archive; uiWorkspace only forwards.
  const workspaces = getServices()?.workspaces as (WorkspacesService & {
    archiveSession?: (id: string, options?: { stopActivity?: boolean }) => Promise<void>
  }) | undefined
  if (typeof workspaces?.archiveSession === 'function') {
    let count = 0
    for (const sessionId of sessionIds) {
      await workspaces.archiveSession(sessionId, { stopActivity: true })
      count += 1
    }
    return count
  }
  const ui = uiWorkspaceService()`,
  )
  t = t.replace(
    `export async function setPinned(sessionId: string, pinned: boolean): Promise<void> {
  const ui = uiWorkspaceService()`,
    `export async function setPinned(sessionId: string, pinned: boolean): Promise<void> {
  // 0.3: pin lives on ctx.workspaces (pinSession / unpinSession), which the sidebar itself flips.
  const workspaces = getServices()?.workspaces as (WorkspacesService & {
    pinSession?: (id: string) => Promise<void>
    unpinSession?: (id: string) => Promise<void>
  }) | undefined
  const direct = pinned ? workspaces?.pinSession : workspaces?.unpinSession
  if (workspaces !== undefined && typeof direct === 'function') {
    await direct.call(workspaces, sessionId)
    return
  }
  const ui = uiWorkspaceService()`,
  )
  write(f, t)
  console.log('pin/archive 改走 workspaces 服务')
}

// 4) SpawnPreview: only the prompt line changes (createSession still uses callRpc)
{
  const f = 'src/client/SpawnPreview.tsx'
  let t = read(f)
  const before = `      await callRpc('session/prompt', {
        sessionId: created.sessionId,
        mode: 'queue',
        content: [{ type: 'text', text: firstMessage }],
        clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      })`
  if (!t.includes(before)) throw new Error('SpawnPreview prompt block not found')
  t = t.replace(before, `      // 0.3 has no plugin-facing session/prompt endpoint: the reference's session face carries it.
      await promptSession(created.sessionId, firstMessage)`)
  if (!t.includes("from './renames.ts'")) {
    t = t.replace(/import \{ callRpc \} from '\.\/rpc\.ts'\n/, `import { callRpc } from './rpc.ts'\nimport { promptSession } from './renames.ts'\n`)
  }
  write(f, t)
  console.log('SpawnPreview 首条消息改走 promptSession')
}
