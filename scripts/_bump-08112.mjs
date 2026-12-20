import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b911 · ').join('b912 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.112'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-20 `0.8.112`：**地图内侧栏（`.statusRailCard`）也变扁**——0.8.111 只改了 `.sidebarQueueCard`，用户反馈「里面的侧边栏怎么还是那样」。同一套值加到 `.statusRailCard`：`min-height: 0`、`padding: 8px 10px`、`gap: 3px`，`.cardTitle`/`.cardSummary` 各 1 行。harness（`http://127.0.0.1:8793/test/index.html` → 点 `tm_sidebarEntry`）实测 rail 卡高 74/55px，截图 `test/shots/rail-flat.png`；`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.111`').join('最新 `0.8.112`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
