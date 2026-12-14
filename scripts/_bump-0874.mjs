import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b873 · ').join('b874 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.74'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.74`：标题读不到的**真正**根因找到：0.3 的 `SessionSummary` 已经没有 `displayTitle`（字段只剩 agentAvailable/formatStatus/sessionId/updatedAt/running/blank/parentSessionId/origin/cwd/projections），标题挪到 `SessionListState.projectionsBySession[id].values.title`。新增 `withDisplayTitles()`（map-state.ts）：把投影里的标题回填到 `byId[id].displayTitle`，未变化时返回原对象以免打断 `useSyncExternalStore` 的身份比较；`MapCanvas`（`props.useSessions`）与 `SidebarQueue`（`services.sessions.list`）两处快照各包一层，几十处读取点因此无需改动。`probe` 之前因残留无头 Edge 占临时 profile 报 EPERM，清理后 151/151。**需重启 DSH**（0.8.73 的 layout/uiWorkspace 注入也在等这次重启）。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.73`').join('最新 `0.8.74`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
