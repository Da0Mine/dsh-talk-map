import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b885 · ').join('b886 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.86'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.86`：外侧栏卡片支持**拖出到输入框/标签栏**，直接复用宿主的原生拖放协议：宿主读的是 MIME `application/x-dsh-session`（值 = SessionId，定义在 `dsh-client-ui-reference/src/client/session-drop.ts`，原生侧栏行与 composer/标签栏都用它）。实现：`SidebarQueue` 的卡片标题加 `draggable` + `data-drag-out`，`onDragStart` 写 `application/x-dsh-session` 与 `text/plain` 两份；`reorder.begin` 增加「从 `[data-drag-out]` 按下不进入重排」的守卫，保证原有拖拽排序不受影响。实测（无头）：dragstart 后 `custom=s2`、`plain=s2`、tooltip=「拖到输入框或标签栏可打开这个会话」。`probe 151/151`。注：只有标题是拖出口，卡片其余区域仍是排序拖拽；若要整卡可拖出需把排序改成长按触发。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.85`').join('最新 `0.8.86`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
