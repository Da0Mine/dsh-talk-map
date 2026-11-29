import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b828 · /g, 'b829 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.29'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.28`', '最新 `0.8.29`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.29`：**把两侧列表做成同一份计算结果**。0.8.28 只统一了"手动顺序"（`shared-order.v1`），但两侧仍有三处不同：① 最近区各自维护 `recentOrder` 本地手动顺序；② 条目集合不同（内侧只看板卡片，外侧额外合成"已完成但没卡片"的会话）；③ 外侧合成条目还带自己的过滤。改法：合成逻辑下沉进 `computeRecentTasks`（新增 `sessionIds` / `isHidden` 参数），两侧传入**完全相同的输入**（`sessions.ids` + 同一套 subagent/blank/archived 谓词）；最近区顺序改为完全由共享计算决定（最后看完优先），移除两侧最近区的拖拽改序（拖动只作用于上方队列）。`openRailCard` 对合成条目回退成按 sessionId 打开。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
