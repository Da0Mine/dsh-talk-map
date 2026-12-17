import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b903 · ').join('b904 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.104'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.104`：**「查看中的卡片临时提前」改成永久提前**。新增 `src/client/view-order.ts`（localStorage `dsh.talk-map.viewed.v1`，最近查看在前，上限 200）；`SidebarQueue` 与 `StatusRail` 的 `rowsWithViewing`/`orderedWithViewing` 由「只有当前 activeSession 浮到最前」改为「viewedOrder 里的会话按查看先后排在最前，其余保持原优先级/拖拽顺序」；`MapCanvas` 在 `viewingSessionId` 变化时 `viewOrder.promote()`，侧栏队列同样。最近任务条的 `manualOrder` 改为 `[...viewedOrder, ...queueOrder]`。拖拽一致性：`SidebarQueue.queueIds` 改为显示顺序（rowsWithViewing），拖拽提交同时把 viewed 前缀写回 viewOrder；`StatusRail` 的拖拽提交走 `commitDragOrder()` 同步两者（`viewOrder.set` 新方法）。效果：看 A → A 最前；看 B → B 最前、A 退到第二；不再还原。`probe 151/151`，离线真鼠标拖拽仍通过（s2 120px / s3 -110px / stored ["s3","s2","s1"]）。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.103`').join('最新 `0.8.104`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
