import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b899 · ').join('b900 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.100'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.100`：用户确认「宿主自己的行能拖、地图内侧栏（指针模式）能拖、只有外侧栏队列卡拖不动」→ 问题只在我们这张卡的 **HTML5 拖拽** 上。0.8.88 时这条拖拽是好的（「可以让位了」），0.8.89 起才拖不动；那一版在 `beginHtml` 里加了 `setDragImage(1×1 透明图)` 并在下一个 tick `remove()` 掉该元素。Chromium 在下一帧才快照拖拽图，元素先被移除可能让拖拽根本起不来（无头 CDP 不敏感，所以离线回归一直绿）。移除整段 setDragImage，恢复浏览器自带的 ghost；保留 0.8.89 的跟随指针（`overHtml` 里写 offsetY）。`probe 151/151`，离线真鼠标：拖起 `translateY(120px)`、兄弟让位 `-110px`、落盘 `["s3","s2","s1"]`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.99`').join('最新 `0.8.100`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
