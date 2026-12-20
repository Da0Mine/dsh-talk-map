import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b914 · ').join('b915 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.115'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-21 `0.8.115`：**0.8.114 间距只减了 8px，用户「没区别」**——补测（`scripts/_rail-measure.mjs`，harness 量 DOM）：0.8.114 后 head 底→首卡 10px（0.8.113 是 18px，因为 `.statusRailPanel` 的 `gap: 8px` 与 `.statusRailList` 的 `padding-top: 10px` 我上一轮没动）。本轮：`.statusRailPanel` gap 8→0、`.statusRailHead` padding-bottom 4→2、`.statusRailList` padding-top 2→0 → **head 底→首卡 0px**（实测 head.bottom=84 / firstCard.top=84）；`最近的任务` 分隔头 margin 2→0、padding-top 6→4；外栏 `.sidebarQueueHead` padding-bottom 2→0、`.sidebarQueueRecentHead` margin 2→0。`probe 151/151`，截图 `test/shots/rail-flat.png`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.114`').join('最新 `0.8.115`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
