import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// 1) renames.ts: add create/delete helpers (official client services)
{
  const f = 'src/client/renames.ts'
  let t = read(f)
  if (!t.includes('createSessionViaService')) {
    t += `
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
`
    write(f, t)
  } else {
    console.log('renames.ts helpers already present')
  }
}

// 2) MapCanvas: workspace create
{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  const before = `            const created = await callRpc<{ workspace: { workspaceId: string } }>('workspace/create', { path })
            importWorkspace(created.workspace.workspaceId, menu.flowX, menu.flowY)`
  if (t.includes(before)) {
    t = t.replace(before, `            const createdId = await createWorkspaceViaService(path)
            importWorkspace(createdId, menu.flowX, menu.flowY)`)
    if (!t.includes('createWorkspaceViaService')) throw new Error('MapCanvas import missing')
    t = t.replace(
      /import \{ ([^}]*) \} from '\.\/rpc\.ts'/,
      (m, names) => `import { ${names} } from './rpc.ts'\nimport { createWorkspaceViaService } from './renames.ts'`,
    )
    write(f, t)
  } else {
    console.log('MapCanvas workspace/create already patched or not found')
  }
}

// 3) SpawnPreview: session create
{
  const f = 'src/client/SpawnPreview.tsx'
  let t = read(f)
  const before = `      const createSession = async (): Promise<{ sessionId: string }> => callRpc<{ sessionId: string }>(
        'session/create',
        pending.parentWorkspaceId !== undefined ? { workspaceId: pending.parentWorkspaceId } : {},
      )`
  if (t.includes(before)) {
    t = t.replace(before, `      const createSession = async (): Promise<{ sessionId: string }> => ({
        sessionId: await createSessionViaService(pending.parentWorkspaceId !== undefined ? { workspaceId: pending.parentWorkspaceId } : {}),
      })`)
    t = t.replace(`import { callRpc } from './rpc.ts'\n`, '')
    t = t.replace(`import { promptSession } from './renames.ts'`, `import { createSessionViaService, promptSession } from './renames.ts'`)
    write(f, t)
  } else {
    console.log('SpawnPreview createSession already patched or not found')
  }
}

// 4) session-actions: workspace delete via service; direct session delete is gone in 0.3 → archive
{
  const f = 'src/client/session-actions.ts'
  let t = read(f)
  const before = `export async function deleteWorkspaceRegistration(workspaceId: string): Promise<void> {
  try {
    await callRpc('workspace/delete', { workspaceId })
  } catch {`
  if (t.includes(before)) {
    t = t.replace(before, `export async function deleteWorkspaceRegistration(workspaceId: string): Promise<void> {
  try {
    await deleteWorkspaceViaService(workspaceId)
  } catch {`)
    t = t.replace(`import { callRpc } from './rpc.ts'`, `import { callRpc } from './rpc.ts'\nimport { deleteWorkspaceViaService } from './renames.ts'`)
    write(f, t)
  } else {
    console.log('deleteWorkspaceRegistration already patched or not found')
  }
}
