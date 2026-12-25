import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b922 · ').join('b923 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.123'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-25 `0.8.123`：**两个功能回归**。① 右键菜单「标为未读」不会变「标为已读」：`rail-menu.tsx` 与 `MapCanvas` 的菜单项 label 都写死 `t(\'menu.markUnread\')`，`unreadNow` 变量没用上；改成 `alreadyWaiting = target.unread === true || sessionActivity.isFinished(id)` 决定 label，并用 `useSyncExternalStore(sessionActivity.subscribe, sessionActivity.revision)` 让菜单开着时也响应；`onPick` 的 alreadyDone 复用该判定。probe 的 11b 段同步改为断言「标记后菜单变成标为已读」+ 点标为已读清除（152/152）。② 地图内栏「最近的任务」双击不平移地图：`reorder.finish()` 每次 pointerup 都写 `dragEndAt`，`shouldIgnoreClick()` 因此对普通点击也真 350ms → 最近卡片的 onClick（含新加的双击）压根走不到；改为 `if (willReorder) dragEndAt.current = Date.now()`。另给内栏最近卡片补上双击聚焦（与队列卡片同规则：单击等 240ms 才 open，320ms 内第二击 → `props.onFocus`）。harness 复验：最近卡片双击 viewport 变（translate 253→619px），单击 `ui.openSession` 打开会话并关地图；队列卡片双击本来就好。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.122`').join('最新 `0.8.123`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
