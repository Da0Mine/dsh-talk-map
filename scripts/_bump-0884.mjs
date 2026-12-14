import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b883 · ').join('b884 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.84'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.84`：`status.keys is not a function` —— 0.3 的 `uiSession.sessionStatus` 快照是**普通对象**，旧构建是 **Map**，而 `sessionActivity.observe()` 里直接 `[...status.keys()]`。改：`session-activity.ts` 导出 `toStatusMap()`（Map / record / undefined 三种都吃），`observe()` 先归一化；`SidebarQueue` 与 `MapCanvas` 的 `statusById` 也统一用 `toStatusMap()`（下游全是 `.get()` 调用）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.83`').join('最新 `0.8.84`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
