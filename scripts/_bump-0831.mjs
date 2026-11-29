import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b830 · /g, 'b831 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.31'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.30`', '最新 `0.8.31`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.31`：修 0.8.30 的运行时崩溃（`ReferenceError: lastOpenedSession is not defined`）——两个文件的 `map-state` import 没补上新符号（脚本先插了用法、后判断"是否已包含"于是跳过 import）。补 `lastOpenedSession` / `rememberOpenedSession` 到 `MapCanvas`，`lastOpenedSession` 到 `SidebarQueue`。probe 150/150（首次有一条 `堆叠格子悬浮恢复` flaky，复跑通过）；`test/recent-promoted.test.mjs` 仍全过。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
