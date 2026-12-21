import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const edits = [
  [`  /* .card is content-box: 224 content + 13px padding each side paints 250 wide. */
  --rail-card-outer: calc(var(--rail-card-w) + 26px);`, `  /* Rail cards are border-box now (see .statusRailCard), so --rail-card-w is the painted card
     width — the measured outer-sidebar card width. */
  --rail-card-outer: var(--rail-card-w);`],
  [`.statusRailCard {
  width: var(--rail-card-w);
  flex: none;`, `.statusRailCard {
  width: var(--rail-card-w);
  /* Border-box: the prop fed from the sidebar's measured card width is the painted width there;
     content-box would paint it 22px wider and disagree again. */
  box-sizing: border-box;
  flex: none;`],
]
for (const [from, to] of edits) {
  if (!t.includes(from)) throw new Error('missing: ' + from.slice(0, 60))
  t = t.replace(from, to)
}
fs.writeFileSync(f, t, 'utf8')
console.log('rail card border-box + outer var fixed')
