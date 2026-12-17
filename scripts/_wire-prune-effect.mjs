import fs from 'node:fs'
const f = 'src/client/index.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
if (!t.includes('dsh-talk-map: ghost card prune')) {
  const anchor = `    }, 'dsh-talk-map: session alerts')`
  if (!t.includes(anchor)) throw new Error('alert effect anchor missing')
  t = t.replace(anchor, anchor + `

    // Cards left behind by a conversation deleted in the sidebar: their session id is gone from
    // the Host's list, so take them off the board once that is confirmed.
    ctx.effect(() => startGhostPrune(), 'dsh-talk-map: ghost card prune')`)
  fs.writeFileSync(f, t, 'utf8')
  console.log('prune effect wired')
} else console.log('already wired')
