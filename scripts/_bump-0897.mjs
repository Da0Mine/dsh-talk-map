import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b896 · ').join('b897 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.97'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.97`：**本轮失败的卡显示绿色待读**——0.3 的 `SessionStatus`（`dsh-client-ui-session-status/src/client/status.ts:16`）除 running / pendingInteraction / completionUnread 外还有 `completionFailed`（「最新未读完成以执行错误结束」），我们没读这个字段，lamp 落到本地 `running→idle` 的 finished 标记，于是 `done`（绿）。改：`SessionStatusFact` 增加 `completionFailed?: boolean`；`MapCanvas.glowOf` 与 `SidebarQueue.lampOf` 在 running 之后判定 `completionFailed === true → \'error\'`（红），优先于 done。另：侧栏队列原先由 `ctx.get(\'uiSession\').sessionStatus` 取状态表（0.3 未注入 → 空），改为接收 footer 槽位的标准 prop `useSessionStatus`（`GlobalStandardProps`，与地图面板同源），`MapToggleButton` 透传；空时回退旧 store。注意：`completionFailed` 只在未读时成立（官方树同语义），主视图正在看的失败轮官方不标；该类仍可能落到本地 finished 的 done 兜底。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.96`').join('最新 `0.8.97`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
