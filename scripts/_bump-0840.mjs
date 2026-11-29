import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b839 · /g, 'b840 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.40'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.39`', '最新 `0.8.40`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.40`：修「右键标记为待查看没反应」。根因：`markViewing()` 每次调用都 `viewSeq += 1`，而两侧栏每个渲染都会重报同一会话 → 标记刚写入，下一次 observe 就命中 `shownAgain` 立刻释放。改法：`markViewing` 增加 `lastViewer` 去抖（同一会话重复上报直接 return），`markFinished` 把 `viewedAt` 对齐到当前序号。新增单测 `test/unread-lazy.test.mjs`：`afterMark=true`、同会话重复观察/上报后 `afterRepeat=true`、切走再切回 `afterReturn=false`，全部通过；probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
