import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b920 · ').join('b921 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.121'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-22 `0.8.121`：**里面侧边栏卡片宽度与外面对齐**。新增 `src/client/sidebar-metrics.ts`（`sidebarCardWidth` store）：`SidebarQueue` 用 `ResizeObserver` 量 `list.clientWidth - 左右 padding`（= 外栏卡片 painted 宽）并 report；`MapCanvas` `useSyncExternalStore` 读出来传给 `StatusRail cardWidth`（未测到时退回 `CARD_W`）。修两个隐藏差：`.statusRailCard` 加 `box-sizing: border-box`（原 content-box，把传入宽再撑大 22px）、`--rail-card-outer` 去掉 `+26px` 改 `var(--rail-card-w)`。harness 实测：外栏卡 341px → 内栏卡 341px、rail 面板 366px（宽随卡宽，无空带）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.120`').join('最新 `0.8.121`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
