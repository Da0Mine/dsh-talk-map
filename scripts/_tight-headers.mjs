import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const edits = [
  [`  gap: 10px;
  /* Tight side padding: the halo is drawn by the panel itself now, not by the list's overflow. */
  padding: 10px 4px 12px;`, `  gap: 8px;
  /* Tight side padding: the halo is drawn by the panel itself now, not by the list's overflow. */
  padding: 0 4px 12px;`],
  [`  /* Card + 12px gutters: at 4px the cards' rounded corners poked out of the panel's own radius. */
  padding: 10px 12px 12px;`, `  /* Card + 12px gutters: at 4px the cards' rounded corners poked out of the panel's own radius. */
  padding: 2px 12px 8px;`],
  [`.statusRailHead {
  padding: 10px 10px 0;
}`, `.statusRailHead {
  padding: 6px 10px 4px;
}`],
  [`.statusRailRecentHead,
.sidebarQueueRecentHead {
  margin: 6px 2px 0;
  padding-top: 8px;`, `.statusRailRecentHead,
.sidebarQueueRecentHead {
  margin: 2px 2px 0;
  padding-top: 6px;`],
  [`.sidebarQueueRecentHead {
  margin: 4px 2px 0;
}`, `.sidebarQueueRecentHead {
  margin: 2px 2px 0;
}`],
  [`.sidebarQueueHead {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex: none;
  padding: 2px 10px 6px;`, `.sidebarQueueHead {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex: none;
  padding: 2px 10px 2px;`],
]
for (const [from, to] of edits) {
  if (!t.includes(from)) throw new Error('missing: ' + from.slice(0, 60))
  t = t.replace(from, to)
}
fs.writeFileSync(f, t, 'utf8')
console.log('spacing tightened:', edits.length, 'rules')
