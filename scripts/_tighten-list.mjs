import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')

// 后一条 .statusRailList 覆盖了内边距，改它
t = t.replace(
  `.statusRailList {
  overflow: visible;
  padding: 10px;
}`,
  `.statusRailList {
  overflow: visible;
  /* 4px: the rail is card-width only, so the side padding is what sets its total width. */
  padding: 10px 4px 12px;
}`,
)

// 卡片是弹性子项，默认会被压窄 → 禁止收缩，保持与地图卡同尺寸
t = t.replace(
  `.statusRailCard {
  width: var(--rail-card-w);`,
  `.statusRailCard {
  width: var(--rail-card-w);
  flex: none;`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('列表内边距 4px + 卡片禁止收缩')
