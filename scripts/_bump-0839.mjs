import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b838 · /g, 'b839 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.39'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.38`', '最新 `0.8.39`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.39`：右键「标记为待查看」对**正在查看的会话**也生效，并引入懒释放：`session-activity` 新增 `markViewing(id)`（两侧栏分别在 `viewingSessionId` / `activeSession` 变化时上报）+ 模块级 `viewSeq / viewedAt / markedView`；`markFinished` 记录标记时的视角序号，`observe` 中新增第三条释放规则 `shownAgain = viewedAt > markedView`——即"切换走再切回来"或"开一次地图再退出"都算重新看过，标记随之释放；`readElsewhere`（宿主 completionUnread true→false）与 `cameBackToIt`（地图 epoch）两条旧规则保留。坑：`markViewing` 里调 `publish()` 会让两侧栏重渲染成环（卡片一个都不渲染），已去掉。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
