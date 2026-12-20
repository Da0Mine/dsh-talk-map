import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b912 · ').join('b913 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.113'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-20 `0.8.113`：**地图内侧栏两个问题**（外栏没有）。① 一直「会话加载中…」的卡：`MapCanvas.recentEntries` 的 `promotedList` 只过滤了 `statusEntries`，没检查 `sessions.byId[sessionId]`——`viewOrder` 里存着已不存在的会话 id，标题落到 `t(\'card.loadingTitle\')`、`updatedAt`/`preview` 都没有（正好是截图那张只有一行字的卡）。改：`promotedList` 要求 summary 存在且非 subagent/blank/archived（与侧栏队列一致）。② 滑动后「队列中的任务」卡短暂消失但空位还在：`StatusRail` 的 FLIP `prevTops` 用 `getBoundingClientRect().top`（随滚动变），滚动后再有 order 变化（状态更新）时 delta 把滚动距离算进去 → 卡片被 translateY 滑出视野两帧。改：`top = rect.top + panelRef.scrollTop`（内容坐标），滚动不再是 reorder 位移。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.112`').join('最新 `0.8.113`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
