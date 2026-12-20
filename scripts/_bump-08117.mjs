import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b916 · ').join('b917 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.117'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-21 `0.8.117`：**两处间距定到 2px**——① 外栏表头下补 2px（`SidebarQueue` 内联 `padding: 2px 16px 8px`，实测 head→首卡 2px；内栏仍是 head padding-bottom 2px 的 2px）；② 「最近的任务」分隔头贴到上一张卡 2px：`.statusRailRecentHead` margin-top -6（抵消 `.statusRailList` gap 8）+ padding-top 2；`.sidebarQueueRecentHead` margin-top -4（抵消外栏 gap 6）+ padding-top 2。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.116`').join('最新 `0.8.117`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
