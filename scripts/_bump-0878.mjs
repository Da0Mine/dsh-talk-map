import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b877 · ').join('b878 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.78'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.78`：**先止损再取证**。止损：用 `plugin_manager set_bundle` 把 `dsh-talk-map` 停用（`application: applied`，无需重启），侧栏恢复。取证：新增客户端崩溃上报链——客户端 `index.ts` 顶层装 `error`/`unhandledrejection` 监听并在 apply 各步打点（apply-start / registered-footer / before-attach / attached / apply-failed，含 stack），POST 到 `/talk-map/client-boot`；宿主该路由改为**落盘** `%TEMP%\\dsh-talk-map-client.log`（上限 64KB）。之前"侧栏整列消失"是插件渲染期抛错/加载期失败，但渲染器 console 我这边读不到，所以只能靠这条通道。`probe 151/151`。下一步：重新启用插件 + 重启一次，然后读日志定位。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.77`').join('最新 `0.8.78`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
