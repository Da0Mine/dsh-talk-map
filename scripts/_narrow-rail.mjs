import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')

// 1) 卡片恢复固定宽度（不改比例）
t = t.replace(
  `.statusRailCard {
  /* Fill the slot instead of a fixed width: the fixed value left a gap on the right when the rail
     was wider and got clipped when it was narrower. */
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;`,
  `.statusRailCard {
  width: var(--rail-card-w);`,
)

// 2) 槽位改成居中（面板比卡片宽时两侧平分余量，而不是贴左）
t = t.replace(
  `.statusRailSlot {
  position: relative;
  width: 100%;
  box-sizing: border-box;
}`,
  `.statusRailSlot {
  position: relative;
  /* Cards keep their own width; any surplus is split evenly so they never hug the left edge. */
  width: 100%;
  box-sizing: border-box;
  display: flex;
  justify-content: center;
}`,
)

// 3) 面板收窄到刚好装下卡片（原来多留了 38px）
t = t.replace(
  `  --rail-w: calc(var(--rail-card-outer) + var(--rail-pad) * 2 + 38px);`,
  `  /* Exactly card + list padding: the previous +38px is what made cards sit off-centre. */
  --rail-w: calc(var(--rail-card-outer) + var(--rail-pad) * 2);`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('卡片恢复原宽 + 面板收窄 + 居中')
