import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b886 · ').join('b887 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.87'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.87`：按宿主原生做法重写侧栏拖拽——**一个手势同时是排序与拖出**。读了 `dsh-client-ui-workspace/src/client/rows/Rows.tsx`：原生行 `draggable`，dragstart 设 `effectAllowed="copyMove"`、`setData("application/x-dsh-session", id)`（可重排时再设 `text/plain`）；列表内的落点把 `dropEffect` 设为 `move` 并提交新顺序，列表外的会话接受者设为 `copy`，dragend 时按 `dropEffect==="copy"` 丢弃待提交的重排。`reorder.ts` 重写为双模式：`beginHtml/overHtml/dropHtml/endHtml`（队列与最近任务用）＋保留 `begin/offsetY` 指针模式（地图内侧栏 StatusRail 仍在用）。**顺带修掉一个既有 bug**：`sharedOrder.update` 接收更新器，而队列把数组直传 → drop 时抛 `work is not a function`，排序其实一直是坏的。实测：drop 后 localStorage 写入 `["s3","s2","s1"]`，payload `application/x-dsh-session`+`text/plain` 都正确；`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.86`').join('最新 `0.8.87`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
