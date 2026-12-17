import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b897 · ').join('b898 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.98'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.98`：**① 更多报错识别**：我们的红色告警源一直挂在 `ctx.remote.$on(\'api-session/error\')`，但 0.3 里 `remote` 必须声明注入才可读，我们 inject 没有它 → `resolveRemote()` 永远 undefined → 任何运行失败都收不到（只剩 0.8.97 的 completionFailed）。已把 `remote`、`uiSession` 加入 `inject`（DSH 自己的 `ui-session-status` 也是如此：`inject=[\'remote\',\'sessionStatus\',…,\'uiSession\']`），`api-session/error` 事件重新接通，所有 agent 运行失败都会亮红灯；`uiSession.sessionStatus` store 也可直接读取。**② 删除会话后卡片残留**：卡片存在我们自己的 board state，与宿主的会话列表无关，删了会话卡片还在，标题取不到 → 显示「会话已不存在」。新增 `src/client/ghost-prune.ts`：订阅 `sessions.list`，见过非空快照之后，某张卡的 sessionId 不在 `byId` 里且连续 2.5 秒都不在 → `canvas.removeCard(cardId)`（同步走 `deleteCards` 持久化）；列表为空的首个快照、`phase === \'loading\'` 均不触发，避免加载期误删。地图卡片与侧栏「最近的任务」都从 board 派生，故一起消失。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.97`').join('最新 `0.8.98`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
