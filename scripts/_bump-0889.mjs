import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b888 · ').join('b889 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.89'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.89`：让被拖的卡片**视觉上跟着指针**。原生 HTML5 拖拽只给一个浏览器 ghost，DOM 元素原地不动，所以看起来"没渲染、松手才动"。改法：① `beginHtml` 用 1×1 canvas 调 `setDragImage` 抑制浏览器 ghost；② `overHtml` 用 `clientY - startY` 写 `offsetY`，队列卡片的 `transform` 因此跟随（这段样式本来就在）；③ 拖起时给该卡 `pointerEvents: none`，否则跟随的卡片挡住光标、兄弟卡片收不到 `dragover`、让位就停了。实测（真鼠标）：拖起卡 `translateY(120px)` + `pointer-events:none`，被让位卡 `-110px`，松手写入 `["s3","s2","s1"]`。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.88`').join('最新 `0.8.89`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
