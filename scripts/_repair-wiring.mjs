import fs from 'node:fs'
const f = 'src/client/index.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
t = t.replace(`import { startGhostPrune } from './ghost-prune.ts'`, `import { repairFloodedBoard } from './board-repair.ts'`)
const before = `    // Cards left behind by a conversation deleted in the sidebar: their session id is gone from
    // the Host's list, so take them off the board once that is confirmed.
    ctx.effect(() => startGhostPrune(), 'dsh-talk-map: ghost card prune')`
if (!t.includes(before)) throw new Error('ghost prune effect block not found')
t = t.replace(before, `    // 2026-12-18: the "ghost prune" (0.8.98) is REMOVED. It deleted every card whose session was
    // missing from one session-list snapshot; on startup that snapshot arrives in pieces, so it
    // wiped the board and the auto-sync re-imported it (twice) at fresh positions.
    // One-time repair of that flood: drop duplicate cards and restore remembered slots.
    ctx.effect(() => repairFloodedBoard(), 'dsh-talk-map: board repair')`)
fs.writeFileSync(f, t, 'utf8')
console.log('index patched')
