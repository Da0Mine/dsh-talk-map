import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const anchor = `.statusRailCard {
  width: var(--rail-card-w);
  flex: none;`
if (!t.includes(anchor)) throw new Error('statusRailCard anchor not found')
if (t.includes('.statusRailCard .cardTitle')) throw new Error('already patched')
const endIdx = t.indexOf('}', t.indexOf(anchor)) + 1
t = t.slice(0, endIdx) + `

/* 0.8.112: same flattened proportions as the sidebar queue cards — the rail inside the map was
   left roomy (104px min-height) while the sidebar got the compact one. */
.statusRailCard {
  min-height: 0;
  padding: 8px 10px;
  gap: 3px;
}
.statusRailCard .cardTitle {
  line-height: 1.25;
  -webkit-line-clamp: 1;
}
.statusRailCard .cardSummary {
  line-height: 1.35;
  -webkit-line-clamp: 1;
}` + t.slice(endIdx)
fs.writeFileSync(f, t, 'utf8')
console.log('statusRailCard compacted')
