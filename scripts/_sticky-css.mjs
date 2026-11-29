import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('.statusRailHead {\n  position: sticky')) {
  t += `
/* The rail's header sticks: once you scroll into 「最近的任务」 it renames itself, and it has to be
   visible for that swap to mean anything. */
.statusRailHead {
  position: sticky;
  top: 0;
  z-index: 3;
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #17181c) 82%, transparent);
  backdrop-filter: blur(6px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

/* Same idea for the sidebar queue: it scrolls inside .sidebarQueueList. */
.sidebarQueueHead {
  position: sticky;
  top: 0;
  z-index: 3;
}
`
  fs.writeFileSync(f, t, 'utf8')
  console.log('CSS: 粘性栏头')
}
