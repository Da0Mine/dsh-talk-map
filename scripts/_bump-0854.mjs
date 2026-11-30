import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b853 · ').join('b854 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.54'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.53`').join('最新 `0.8.54`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.54`：**结案**。b853 的释放打点直接点名：`08:30:13 mark finished=true manual=true total=536` 紧跟 `08:30:13 release forget session-09`。`forget` 只有侧栏三处卡片点击处理器会调（`forget(row.sessionId)` 后 `openSessionInUi`）。根因是菜单在 **pointerdown** 就关闭并卸载，浏览器随后把同一手势的 `click` 派发给下面的卡片 → 卡片处理器执行 `forget` + 打开对话，把刚写入的标记连同"已读"记录一起清掉；同时 `openSessionInUi` 会切走会话，所以看起来"什么都没发生"。改法：`rail-menu.tsx` 记录 `menuClosedAt`，导出 `menuJustClosed(400ms)`；侧栏三处卡片点击与 `MapCanvas.openSession` 在动作前 `if (menuJustClosed()) return`。离线按真实时序复现（菜单点击后再向卡片补发一次 click）：`manual(1): s6` 保持、`rows` 出现 `s6 → done`、日志无 `release` 行。probe 151/151、两个 unread 单测通过。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
