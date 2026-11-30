import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')

// 1) 留出余地：左右各 12px，面板 = 卡 250 + 24 = 274，圆角处不再溢出
t = t.replace(`  --rail-pad: 4px;`, `  --rail-pad: 12px;`)
t = t.replace(
  `.statusRailList {
  overflow: visible;
  /* 4px: the rail is card-width only, so the side padding is what sets its total width. */
  padding: 10px 4px 12px;
}`,
  `.statusRailList {
  overflow: visible;
  /* Card + 12px gutters: at 4px the cards' rounded corners poked out of the panel's own radius. */
  padding: 10px 12px 12px;
}`,
)

// 2) 描边只留右侧（与地图接壤），改用右侧 light bar + 右向光晕；去掉整圈 outline
t = t.replace(
  `.statusRail[data-open="1"] .statusRailPanel {
  /* A real edge line plus a soft halo: the frosted panel alone did not separate from the canvas. */
  outline: 1px solid rgba(255, 255, 255, 0.3);
  outline-offset: -1px;
  animation: railEdgeGlow 900ms cubic-bezier(0.22, 0.61, 0.36, 1) both;
}`,
  `/* Only the edge that meets the canvas is lit: a right-side hairline plus a right-only halo. */
.statusRail[data-open="1"] .statusRailPanel {
  border-right: 1px solid rgba(255, 255, 255, 0.28);
  animation: railEdgeGlow 900ms cubic-bezier(0.22, 0.61, 0.36, 1) both;
}`,
)

t = t.replace(
  /@keyframes railEdgeGlow \{[\s\S]*?\n\}/,
  `@keyframes railEdgeGlow {
  from {
    box-shadow: 0 0 0 rgba(255, 255, 255, 0);
    border-right-color: rgba(255, 255, 255, 0.1);
  }
  to {
    /* Positive x-offset with a negative spread keeps the glow on the right edge only. */
    box-shadow: 12px 0 28px -10px rgba(255, 255, 255, 0.24);
    border-right-color: rgba(255, 255, 255, 0.32);
  }
}`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('留出余地 + 只描右侧')
