import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b898 · ').join('b899 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.99'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.99`：外侧栏队列卡片「又拖不动」排查。离线真鼠标拖拽仍然通过（s2 `translateY(120px)`、s3 让位 `-110px`、落盘 `["s3","s2","s1"]`），0.8.90 之后 `reorder.ts` 无改动，`SidebarQueue` 只在 0.8.97 多调用了一次槽位 prop `useSessionStatus`。已把该 hook 调用与 `MapToggleButton` 的透传移除，状态表改由 0.8.98 注入的 `uiSession.sessionStatus` store 读取（同一张表，含 completionFailed）。`probe 151/151`。插件冲突扫描：profile 里所有 client.js 只有 dsh-pet 有组件内 `onDragStart`（宠物自身元素），无其它插件对 dragstart/全局拖拽做阻止；今日 12:43/14:02 更新的 skin-maid-atelier、rewind、mnemon 等插件不含 drag 处理器；皮肤插件的全局 pointerdown/mousedown 仅在其窄屏抽屉 dismiss 的 400ms 窗口内 preventDefault。待用户确认「拖不动」具体是队列内排序、拖出到输入框，还是宿主原生侧栏行。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.98`').join('最新 `0.8.99`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
