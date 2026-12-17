import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

{
  const f = 'src/client/index.ts'
  let t = read(f)
  if (!t.includes("from './ghost-prune.ts'")) {
    t = t.replace(
      `import { attachAlertSource } from './session-alerts.ts'`,
      `import { attachAlertSource } from './session-alerts.ts'
import { startGhostPrune } from './ghost-prune.ts'`,
    )
  }
  // inject: the error stream (remote) and the status table (uiSession) are services like the rest;
  // DSH's own ui-session-status plugin injects both. Without declaring them, cordis throws on read.
  const beforeInject = `export const inject = ['slots', 'sessions', 'workspaces', 'layout', 'uiWorkspace']`
  if (t.includes(beforeInject)) {
    t = t.replace(beforeInject, `export const inject = ['slots', 'sessions', 'workspaces', 'layout', 'uiWorkspace', 'remote', 'uiSession']`)
  } else {
    console.log('inject anchor not found; current:', (t.match(/export const inject[^\n]*/) ?? ['<none>'])[0])
  }
  // prune ghost cards right after the alert wiring
  const anchor = `    }, 'dsh-talk-map: session alerts')`
  if (!t.includes('startGhostPrune')) {
    t = t.replace(anchor, `    }, 'dsh-talk-map: session alerts')

    // Cards left behind by a conversation deleted in the sidebar: their session id is gone from
    // the Host's list, so take them off the board once that is confirmed.
    ctx.effect(() => startGhostPrune(), 'dsh-talk-map: ghost card prune')`)
  }
  write(f, t)
}
