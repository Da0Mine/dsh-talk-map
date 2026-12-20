import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const edits = [
  // rail panel gap (between head and list) 8 -> 0
  [`  display: flex;
  flex-direction: column;
  gap: 8px;
  /* Frosted glass, CSS-only: a translucent fill plus one backdrop blur pass.`, `  display: flex;
  flex-direction: column;
  gap: 0;
  /* Frosted glass, CSS-only: a translucent fill plus one backdrop blur pass.`],
  // head padding bottom 4 -> 2
  [`.statusRailHead {
  padding: 6px 10px 4px;
}`, `.statusRailHead {
  padding: 6px 10px 2px;
}`],
  // list padding top 2 -> 0
  [`.statusRailList {
  overflow: visible;
  /* Card + 12px gutters: at 4px the cards' rounded corners poked out of the panel's own radius. */
  padding: 2px 12px 8px;
}`, `.statusRailList {
  overflow: visible;
  /* Card + 12px gutters: at 4px the cards' rounded corners poked out of the panel's own radius. */
  padding: 0 12px 8px;
}`],
  // recent divider tighter
  [`.statusRailRecentHead,
.sidebarQueueRecentHead {
  margin: 2px 2px 0;
  padding-top: 6px;`, `.statusRailRecentHead,
.sidebarQueueRecentHead {
  margin: 0 2px 0;
  padding-top: 4px;`],
  // outer sidebar head bottom 2 -> 0
  [`.sidebarQueueHead {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex: none;
  padding: 2px 10px 2px;`, `.sidebarQueueHead {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex: none;
  padding: 2px 10px 0;`],
  [`.sidebarQueueRecentHead {
  margin: 2px 2px 0;
}`, `.sidebarQueueRecentHead {
  margin: 0 2px 0;
}`],
]
for (const [from, to] of edits) {
  if (!t.includes(from)) throw new Error('missing: ' + from.slice(0, 50))
  t = t.replace(from, to)
}
fs.writeFileSync(f, t, 'utf8')
console.log('tighter done', edits.length)
