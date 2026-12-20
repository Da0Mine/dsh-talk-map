import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b913 · ').join('b914 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.114'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-21 `0.8.114`：**内外侧栏上下再收紧**（用户：队列中的任务↔卡片、最近的任务↔上下都要靠近）。`talk-map.module.css`：`.statusRailList` gap 10→8 / padding-top 10→0，`.statusRailHead` padding 10px 10px 0→6px 10px 4px，`.statusRailList`（内栏覆盖块）padding-top 2、bottom 8；`.statusRailRecentHead/.sidebarQueueRecentHead` margin 6→2 / padding-top 8→6；`.sidebarQueueHead` padding-bottom 6→2；`.sidebarQueueRecentHead` margin 4→2。截图复核：`test/shots/rail-flat.png`、`test/shots/sidebar-flat.png`；`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.113`').join('最新 `0.8.114`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
