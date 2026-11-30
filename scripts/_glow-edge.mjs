import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')

// 1) 卡片比例对齐地图卡：去掉 84px 的矮覆盖，沿用 .card 的 224x104
t = t.replace(
  `.statusRailCard {
  width: var(--rail-card-w);
  min-height: 84px;`,
  `.statusRailCard {
  width: var(--rail-card-w);
  /* Same proportions as a board card: .card's 224 × 104. The old 84px override made rail cards
     visibly squatter than the map's. */`,
)

// 2) 再窄一点：内边距 10 → 4，面板 = 卡 250 + 8 = 258
t = t.replace(
  `  --rail-pad: 10px;`,
  `  --rail-pad: 4px;`,
)
t = t.replace(
  `  /* Room for the lamp halo: an overflow:auto box clips on both axes, and the glow spreads 40px. */
  padding: 16px 18px 18px;`,
  `  /* Tight side padding: the halo is drawn by the panel itself now, not by the list's overflow. */
  padding: 10px 4px 12px;`,
)

// 3) 展开时的白色发光描边（缓慢亮起，收起时不存在）
t = t.replace(
  `.statusRailPanel {
  /* Hairline edge only — the old inset white wash (26px/64px) read as a hazy sheet. */
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}`,
  `.statusRailPanel {
  /* Hairline edge only — the old inset white wash (26px/64px) read as a hazy sheet. */
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}

/* Open: a white edge glow eases in slowly so the rail separates from the canvas behind it. */
.statusRail[data-open="1"] .statusRailPanel {
  animation: railEdgeGlow 900ms cubic-bezier(0.22, 0.61, 0.36, 1) both;
}

@keyframes railEdgeGlow {
  from {
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.06),
      0 0 0 rgba(255, 255, 255, 0);
  }
  to {
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.26),
      0 0 18px rgba(255, 255, 255, 0.16),
      0 0 42px rgba(255, 255, 255, 0.08);
  }
}`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('比例对齐 + 收窄 + 白光描边')
