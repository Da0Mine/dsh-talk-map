import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b910 · ').join('b911 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.111'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-20 `0.8.111`：**侧边栏卡片变扁**（用户要求一列显示更多）。`talk-map.module.css` 在 `.sidebarQueueCard` 作用域内改：`min-height: 0`（原 .card 104px）、`padding: 8px 10px`、`gap: 3px`、`.cardTitle`/`.cardSummary` 各收成 1 行（`-webkit-line-clamp: 1`）。地图内侧栏 `.statusRailCard` 不动。离线 demo 实测（`scripts/_sidebar-flat-shot.mjs`，headless Edge + `demo/index.html?demo=1` + Alt+F 开队列）：卡片高 55px（无摘要）/ 74px（有摘要），改前约 104px；截图 `test/shots/sidebar-flat.png`。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.110`').join('最新 `0.8.111`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
