import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b908 · ').join('b909 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.109'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-20 `0.8.109`：**当前查看的会话没有排到最前**——`recent-tasks.ts` 里前缀顺序写成了 `[...promotedList, promoted]`，而 `promotedList` 又过滤掉了 `activeSession`，结果正在看的卡排在已看栈后面（截图：「最近的任务」第一条是「插件更新每天轮询」，正在看的「对话地图插件交互与布局改造」在下面）。改为 `promoted`（当前会话）在前，`promotedList` 跟随。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.108`').join('最新 `0.8.109`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
