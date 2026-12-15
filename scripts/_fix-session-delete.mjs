import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  const before = `            await deleteSessionsDirect(sessionIds)
            await deleteWorkspaceRegistration(groupId)
          }
        } else {
          await deleteSessionsDirect(sessionIds)
          await deleteWorkspaceRegistration(groupId)
        }`
  if (!t.includes(before)) throw new Error('deleteWorkspace fallback block not found')
  t = t.replace(before, `            // 0.3 has no public session/delete; archive is the restorable equivalent the sidebar
            // itself offers, and the Host refuses nothing here.
            await archiveSessions(sessionIds)
            await deleteWorkspaceRegistration(groupId)
          }
        } else {
          await archiveSessions(sessionIds)
          await deleteWorkspaceRegistration(groupId)
        }`)
  t = t.replace(`import { archiveSessions, deleteSessionsDirect, deleteWorkspaceRegistration, recycleBinReady, setPinned, trashSessions } from './session-actions.ts'`,
    `import { archiveSessions, deleteWorkspaceRegistration, recycleBinReady, setPinned, trashSessions } from './session-actions.ts'`)
  write(f, t)
}

{
  const f = 'src/client/session-actions.ts'
  let t = read(f)
  const before = `export async function deleteSessionsDirect(sessionIds: readonly string[]): Promise<void> {`
  if (!t.includes(before)) throw new Error('deleteSessionsDirect not found')
  t = t.replace(before, `export async function deleteSessionsDirect(_sessionIds: readonly string[]): Promise<void> {
  // DSH 0.3 exposes no session/delete endpoint to plugins (checked the client API catalog and the
  // host schemas). Callers should archive or use the recycle-bin route instead.
  throw new Error('当前 DSH 版本没有公开的会话删除接口（请用归档或回收站）')
}

async function deleteSessionsDirectLegacy(sessionIds: readonly string[]): Promise<void> {`)
  write(f, t)
}
