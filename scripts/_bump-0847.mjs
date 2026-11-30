import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b846 · ').join('b847 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.47'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.46`').join('最新 `0.8.47`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.47`：加**调试面板**（队列标题右侧「调试」按钮）——按用户要求把"到底谁把标记吃了"变成可读事实。面板显示：`viewing`（判定出的当前会话）、`finished` / `manual` / `forcedRead` 三个集合、`rows` 与 `recent` 每条的 lamp、以及菜单点击日志（`menu unread target=… unread=… done=…`）。离线实测（`?queue=1`）：点「调试」后面板显示 `rows(3): s2→waiting s3→done s1→running`；对待查看行点标为未读后变成 `forcedRead(1): s3`、`rows(2)`，日志 `menu unread target=s3 unread=true done=true`。确认服务端加载的确是本地副本：profile 的 `dsh-talk-map` 是指向 `D:/Plugins/dsh-talk-map` 的 Junction，bundle `b846`、0.8.46，与开发副本逐字节一致。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
