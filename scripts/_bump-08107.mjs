import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b906 · ').join('b907 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.107'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-20 `0.8.107`：**查看过的卡片从侧栏消失**——0.8.104 的 `viewOrder` 只重排「已经在列表里的」行，没有让「查看后灯被清掉」的卡片继续留在列表里：查看会话 → `sessionActivity.acknowledge` 清掉 done 灯，`rows` 只在有灯/草稿时才收录 → 该卡掉出队列；`recentRows` 的 `promoted` 只保当前 activeSession，切到别的会话后旧卡只剩「曾在历史里」才在「最近的任务」出现，否则整个侧栏里消失（`session-ae6d039b-fde0-4afa-b24a-4d443d579d87` 无卡问题即此，板上有卡 x=320 y=174 / Scientific WorkPlace）。改：`SidebarQueue` 的 `rows` memo 在 `manualUnread` 之后补 `viewedOrder` 里的会话（summary 存在、非 blank、非 subagent、非 archived 才补，已存在则跳过）→ 已读卡片继续留在侧栏并因 `rowsWithViewing` 排在前面；`MapCanvas.statusEntries` 同步补（地图内侧栏一致）。**注意**：`viewedOrder` 在 MapCanvas 里被 `statusEntries` 引用，必须声明在 `statusEntries` 之前，第一版放到 L1187 报 `Cannot access \'viewedOrder\' before initialization`（probe 0/0），已前移到 `statusEntries` 之前；probe 151/151。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.106`').join('最新 `0.8.107`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
