import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const anchor = `.sidebarQueueCard:active {
  cursor: pointer;
}`
if (!t.includes(anchor)) throw new Error('sidebarQueueCard anchor not found')
if (t.includes('.sidebarQueueCard .cardTitle')) throw new Error('already patched')
t = t.replace(anchor, anchor + `

/* 0.8.111: a flatter sidebar card — same faces (title, preview, time, chip), less air, so a column
   fits roughly twice as many conversations. Scoped to the sidebar: the map rail keeps the roomier
   proportions. */
.sidebarQueueCard {
  min-height: 0;
  padding: 8px 10px;
  gap: 3px;
}
.sidebarQueueCard .cardTitle {
  line-height: 1.25;
  -webkit-line-clamp: 1;
}
.sidebarQueueCard .cardSummary {
  line-height: 1.35;
  -webkit-line-clamp: 1;
}`)
fs.writeFileSync(f, t, 'utf8')
console.log('sidebar card CSS tightened')
