import fs from 'node:fs'
const f = 'src/client/talk-map.module.css'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  --rail-w: calc(var(--rail-card-outer) + var(--rail-pad) * 2);`,
  `  /* +1px: the open-state right edge line lives inside the panel's width. */
  --rail-w: calc(var(--rail-card-outer) + var(--rail-pad) * 2 + 1px);`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('面板宽度 +1px 容纳右边线')
