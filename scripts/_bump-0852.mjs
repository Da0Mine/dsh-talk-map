import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b851 · ').join('b852 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.52'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.51`').join('最新 `0.8.52`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.52`：① 菜单点击后立刻把**存储真值**打进日志：`mark finished=<bool> manual=<bool> total=<n>`（ack 分支为 `ack …`）。这样下次贴面板就能区分"存储没收下"与"面板/列表读到旧快照"，不必再猜。② 订阅方式换成 `sessionActivity.revision()` 计数器 + 直接读集合：`getSnapshot` / `manualSnapshot` 等返回的 Set 身份在个别时序下被怀疑保留旧快照（面板长期显示 `manual(0)`），计数器不依赖对象身份。已改 `DebugPanel`、`SidebarQueue` 的 finished/manualUnread/forcedRead 三处。离线 `?queue=1` 复测：`after` 面板为 `manual(1): s6`、`rows(4)` 含 `s6 → done`，日志 `mark finished=true manual=true total=1`。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
