/**
 * Session / Workspace rename on DSH 0.3.
 *
 * 0.2 used `connection.rpc.call('/api', 'session/rename', ...)`. In 0.3 the client keeps no
 * `connection` service for plugins, so that call had nowhere to go (and the optional chain swallowed
 * it — the menu item looked dead). The shipped UI renames through the retained-session reference
 * instead:
 *
 *   const result = await sessions.using(id, { source }, ref => ref.binding.session.rename(title))
 *   await workspaces.rename(workspaceId, title)
 *
 * `sessions` and `workspaces` are both injected by this plugin, so these are the official channels.
 */
import type { SessionsService, WorkspacesService } from './dsh.ts'
import { getServices } from './map-state.ts'
import { callRpc } from './rpc.ts'

interface RenameResult {
  ok: boolean
  error?: { message?: string; code?: string }
}

/** Rename one conversation; throws with the Host's own message when it refuses. */
export async function renameSessionTitle(sessionId: string, title: string): Promise<void> {
  const sessions = getServices()?.sessions as (SessionsService & {
    using?: <T>(target: string, options: { source: string }, operation: (reference: {
      binding: { session: { rename(next: string): Promise<RenameResult> } }
    }) => T | Promise<T>) => Promise<T>
  }) | undefined
  if (typeof sessions?.using === 'function') {
    const result = await sessions.using(
      sessionId,
      // The shipped workspace UI's own source label; runtime accounting only.
      { source: 'workspaceOperation' },
      reference => reference.binding.session.rename(title),
    ) as RenameResult | undefined
    if (result !== undefined && result.ok === false) {
      throw new Error(result.error?.message ?? result.error?.code ?? 'rename rejected')
    }
    return
  }
  await callRpc('session/rename', { sessionId, title })
}

/** Rename one workspace (the frame on the map); throws when the Host refuses. */
export async function renameWorkspaceTitle(workspaceId: string, title: string): Promise<void> {
  const workspaces = getServices()?.workspaces as (WorkspacesService & {
    rename?: (id: string, next: string) => Promise<unknown>
  }) | undefined
  if (typeof workspaces?.rename === 'function') {
    await workspaces.rename(workspaceId, title)
    return
  }
  await callRpc('workspace/rename', { workspaceId, title })
}

/**
 * Send one message into a conversation (used by the spawn preview, mode 'none').
 * 0.2's `session/prompt` endpoint has no plugin-reachable RPC in 0.3; the reference's session face
 * carries the same verb.
 */
export async function promptSession(sessionId: string, text: string): Promise<void> {
  const sessions = getServices()?.sessions as (SessionsService & {
    using?: <T>(target: string, options: { source: string }, operation: (reference: {
      binding: { session: { prompt(content: { type: 'text'; text: string }[], mode: string): Promise<RenameResult> } }
    }) => T | Promise<T>) => Promise<T>
  }) | undefined
  if (typeof sessions?.using === 'function') {
    const result = await sessions.using(
      sessionId,
      { source: 'workspaceOperation' },
      reference => reference.binding.session.prompt([{ type: 'text', text }], 'queue'),
    ) as RenameResult | undefined
    if (result !== undefined && result.ok === false) {
      throw new Error(result.error?.message ?? result.error?.code ?? 'prompt rejected')
    }
    return
  }
  await callRpc('session/prompt', {
    sessionId,
    mode: 'queue',
    content: [{ type: 'text', text }],
    clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
}

/** 0.3: sessions.create(opts) returns the new SessionId (0.2 used an RPC envelope). */
export async function createSessionViaService(opts: { workspaceId?: string } = {}): Promise<string> {
  const sessions = getServices()?.sessions as { create?: (options: { workspaceId?: string }) => Promise<string> } | undefined
  if (typeof sessions?.create === 'function') return sessions.create(opts)
  const created = await callRpc<{ sessionId: string }>('session/create', opts)
  return created.sessionId
}

/** 0.3: workspaces.create({ path }) returns the WorkspaceView (workspaceId on it). */
export async function createWorkspaceViaService(path: string): Promise<string> {
  const workspaces = getServices()?.workspaces as { create?: (input: { path: string }) => Promise<{ workspaceId: string }> } | undefined
  if (typeof workspaces?.create === 'function') {
    const view = await workspaces.create({ path })
    return view.workspaceId
  }
  const created = await callRpc<{ workspace: { workspaceId: string } }>('workspace/create', { path })
  return created.workspace.workspaceId
}

/** Drop one Workspace registration (sessions and files stay). */
export async function deleteWorkspaceViaService(workspaceId: string): Promise<void> {
  const workspaces = getServices()?.workspaces as { delete?: (id: string) => Promise<void> } | undefined
  if (typeof workspaces?.delete === 'function') {
    await workspaces.delete(workspaceId)
    return
  }
  await callRpc('workspace/delete', { workspaceId })
}
