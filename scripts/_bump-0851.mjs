import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b850 · ').join('b851 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.51'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.50`').join('最新 `0.8.51`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.51`：**全量审了"谁会清掉手动标记"**，找到最后两条还在吃的规则——它们恰好都命中"给正在看的会话标为未读"这一种情形：① `cameBackToIt`（`mainView > 0 && markedEpoch < panelEpoch`）——正在看的会话一定 `mainView > 0`，你每次开关地图（`beginPanelSession` 让 `panelEpoch +1`）就会把标记释放；② `readElsewhere`（宿主 `completionUnread` true→false）——你聚焦到那个会话时宿主会立刻把 unread 置 false。两条现在都加了 `!manualUnread.has(id)` 前置：**手动标记只由 `acknowledge`（重新打开该对话 / 右键标为已读）或 `forget`（会话被删/归档）清除**。审计结果：全文件仅 3 处 `manualUnread.delete`，分别位于 observe 释放块（已不可能命中手动标记）、acknowledge、forget。新增单测 `test/unread-mainview.test.mjs` 复刻该场景：`beginPanelSession` → 标记 → 两拍 observe → 再 `beginPanelSession` → 宿主 true→false，`afterTwoObserves/afterHostFlip` 均为 true，`acknowledge` 后 false。`unread-lazy` 与 `probe 151/151` 同绿；离线 `?queue=1` 标记链路 `manual(1): s6` / `rows(4)` 出现 `s6 → done`。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
