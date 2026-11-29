import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b831 · /g, 'b832 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.32'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.31`', '最新 `0.8.32`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.32`：置顶终于和"瞄准镜"用**同一个信号**。之前置顶判定是 `sessions.current ?? mainView ?? currentSessionId()`，而卡片的四角括号用的是 `currentSessionId() ?? mainView`——括号是对的、置顶却打到了别的会话上，两边判定不同源是根因。改正为与括号完全一致：`currentSessionId() ?? mainViewSessionId ?? sessions.current ?? lastOpenedSession()`，外侧栏同序。另外补充语义：正在看的会话若**在队列区**（有灯/草稿），也临时提到队列第一位（原来只处理最近区）。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
