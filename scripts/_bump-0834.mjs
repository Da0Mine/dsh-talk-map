import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b833 · /g, 'b834 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.34'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.33`', '最新 `0.8.34`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.34`：① 两侧顺序不齐的真正原因之一：**共享顺序里混了两种 id 语汇**——内侧存 cardId、外侧存 sessionId，同一份数组在两边解释不同。现在统一为 sessionId（内侧读写时用 `sessionOfCard` 映射）。② 最近任务恢复拖拽：拖拽结果写进共享顺序（`recent-tasks` 新增 `manualOrder` 参数，两侧都传），因此拖动后两侧仍一致；未拖过的条目按"最后看完"排序。③ 外侧观看者改为**优先 `lastOpenedSession()`**（地图关闭时宿主 `current` 常是旧值），再退 `currentSessionId()` / 主视图。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
