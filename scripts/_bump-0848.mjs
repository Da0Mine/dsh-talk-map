import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b847 · ').join('b848 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.48'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.47`').join('最新 `0.8.48`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.48`：调试面板给出决定性证据——点「标为未读」后日志有 `menu unread target=…`，但面板 `manual(0)` 仍为空，说明标记写进去又被立刻抹掉。真因是 0.8.39 引入的 `shownAgain` 规则（`viewedAt > markedView` 即释放）：两侧栏每 500ms 上报当前会话，viewSeq 一直递增，标记写下后下一拍就被判成"又看了一次"。改法：**删掉 shownAgain 规则**，只保留两条释放路径——宿主 `completionUnread` true→false，以及地图重新打开后命中该会话（`cameBackToIt`）；打开会话时本来就走 `acknowledge`。单测改为 `afterSwitchBack=true`、`acknowledge` 后 `=false`。离线实测（外侧真实队列，`?queue=1`）：recent 里无灯卡 `s6` 右键标为未读 → `finished(1): s6`、`manual(1): s6`、`rows` 从 3 变 4 且出现 `s6 → done`、recent 只剩 `s5`。调试面板暂时保留。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
