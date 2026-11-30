import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')

// 1) 卡片填满槽位：原来是固定 --rail-card-w，比槽窄就左对齐（看起来"不在中间"），比槽宽就被裁掉
t = t.replace(
  `.statusRailCard {
  width: var(--rail-card-w);`,
  `.statusRailCard {
  /* Fill the slot instead of a fixed width: the fixed value left a gap on the right when the rail
     was wider and got clipped when it was narrower. */
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;`,
)
t = t.replace(
  `.statusRailSlot {
  position: relative;
}`,
  `.statusRailSlot {
  position: relative;
  width: 100%;
  box-sizing: border-box;
}`,
)

// 2) 毛玻璃回来了（只用 CSS blur，不装 SVG 位移滤镜）
t = t.replace(
  `  /* Solid fill on request: the frosted panel cost a full-screen blur every frame. */
  background: var(--dsw-alias-bg-elevated, #14161c);`,
  `  /* Frosted glass, CSS-only: a translucent fill plus one backdrop blur pass. (The expensive part
     that was removed earlier was the SVG displacement filter, not this.) */
  background: color-mix(in srgb, #14161c 68%, transparent);
  backdrop-filter: blur(14px) saturate(1.15);
  -webkit-backdrop-filter: blur(14px) saturate(1.15);`,
)
t = t.replace(
  `.statusRailPanel {
  /* Plain hairline edge only. The old inset white wash (26px/64px) was what still read as a
     frosted, hazy panel after the backdrop-filter was removed. */
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}`,
  `.statusRailPanel {
  /* Hairline edge only — the old inset white wash (26px/64px) read as a hazy sheet. */
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('卡片填满 + 毛玻璃已恢复')
