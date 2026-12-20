import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b907 · ').join('b908 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.108'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-20 `0.8.108`：**回退 0.8.107 把 viewed 卡塞进「队列中的任务」**（`rows` 里加 viewedOrder 导致所有看过的会话都进了队列 → 用户：「侧边栏搞成一堆，所有卡片都到队列中」。根因：`viewOrder` 是 200 上限的「看过顺序」，不能当队列成员资格）。改为放进「最近的任务」条：`recent-tasks.ts` 新增 `promotedList`（与 `promoted` 一起做前缀，跳过 `listed`/重复），`limit + prefix.length` 不挤占普通 recent 名额；`SidebarQueue` 与 `MapCanvas` 的 `computeRecentTasks` 传 `promotedList`（来自 `viewedOrder`，过滤 activeSession / 已在 rows / 无 summary / subagent / blank / archived）；`rows`、`statusEntries` 恢复原样（0.8.107 加的两段 viewed 循环已删）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.107`').join('最新 `0.8.108`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
