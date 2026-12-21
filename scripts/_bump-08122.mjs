import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b921 · ').join('b922 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.122'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-22 `0.8.122`：**「商汤小浣熊: client has aborted request (HTTP 499, 999990)」没显示异常**。查 `session-ca8ce387` L843-848：`assistant/attempt` finish failure → `turn/end` `reason.kind=\'error\'` code `PI_AI_ERROR` →（正常有 `agent/error`→`api-session/error`）→ 45ms 后「继续任务」`turn/start` 2（自动续跑）→ 旧 `session-alerts.onStatus` 见 `api-session/status true` 就把 alert 删了，所以灯从没显示。改：新 run 不再清 alert，只由「再进会话（main view）/标记已读」清。另查 `D:/magpie/data/usage.jsonl`：`err_type` 24 种（`agent_canceled`=499、`rate_limit_error`、`quota_exceeded_error`、`upstream_error`、`server_error`、`api_error`、`provider_error`、`permission_error`、`invalid_request_error`、`reply_loop`…）——插件不按类型/文本判别，host 任何 `turn/end` error 都走 `api-session/error`，类型无关。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.121`').join('最新 `0.8.122`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
