import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b841 · ').join('b842 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.42'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.41`').join('最新 `0.8.42`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.42`：找到「右键标记为待查看没反应」的真因——外侧 `rows` 里有一行 `if (lamp === done && opened.has(sessionId)) continue`：标记本身写进去了，但刚看过的会话在「已读集合」里，于是整行被跳过，界面没有任何变化。改法：`markFinished` 同时调用 `readArchive.forget(sessionId)`（标为未读即"还没读过"），清掉已读记录后该卡片立刻以「待查看」回到队列与最近任务。probe 150/150；`test/unread-lazy.test.mjs` 仍通过。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
