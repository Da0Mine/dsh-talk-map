import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b909 · ').join('b910 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.110'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-20 `0.8.110`：**「本轮运行失败 terminated: other side closed (UND_ERR_SOCKET)」红 lamp 没识别到**。查会话日志 `session-3235c69b-…` L2705：`turn/end` 的 `reason.kind=\'error\'`、message = 该串（host 会记 failed=true 并发 `agent/error`→`api-session/error`）。但 `ui-session-status` 的 `completionFailed = unread && failed`（在看就不算 unread），而插件 `session-alerts.ts` 的 reconcile 是「mainView>0 就删 alert」——失败发生在你正看着的会话时，alert 立刻被自己清掉，切到别的会话后红 lamp 也就没有。改：`raisedInView` 记「失败发生在当前视图里」→ 该 alert 不在 mainView 时清；离开视图后才算「可以确认」，再进来或新一轮（api-session/status true）才清。这样失败后切走，卡片上会留红色 error。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.109`').join('最新 `0.8.110`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
