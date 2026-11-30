import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
`@keyframes railEdgeGlow {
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
`@keyframes railEdgeGlow {
  from {
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.06),
      0 0 0 rgba(255, 255, 255, 0);
    outline-color: rgba(255, 255, 255, 0);
  }
  to {
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.34),
      0 0 22px rgba(255, 255, 255, 0.22),
      0 0 52px rgba(255, 255, 255, 0.12);
    outline-color: rgba(255, 255, 255, 0.3);
  }
}`,
)
t = t.replace(
`.statusRail[data-open="1"] .statusRailPanel {
  animation: railEdgeGlow 900ms cubic-bezier(0.22, 0.61, 0.36, 1) both;
}`,
`.statusRail[data-open="1"] .statusRailPanel {
  /* A real edge line plus a soft halo: the frosted panel alone did not separate from the canvas. */
  outline: 1px solid rgba(255, 255, 255, 0.3);
  outline-offset: -1px;
  animation: railEdgeGlow 900ms cubic-bezier(0.22, 0.61, 0.36, 1) both;
}`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('描边加强')
