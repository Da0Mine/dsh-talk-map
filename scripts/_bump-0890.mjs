import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b889 · ').join('b890 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.90'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.90`：修「直接拖不动了」——0.8.89 给拖拽源加了 `pointerEvents: none`，**Chromium 会把拖拽源失去命中测试当作手势中断**，于是拖不起来。改：① 移除该样式（跟随指针的卡片仍能收到 dragover，`overHtml` 是按 `clientY` 与起始几何算目标槽位的，不依赖事件落在哪张卡上）；② ghost 抑制从游离 canvas 改成挂在 body 上的 1×1 透明 `Image`（游离元素也可能让 Chromium 放弃拖拽），下一次事件循环移除。实测（真鼠标）：拖起卡 `translateY(120px)`、兄弟卡 `-110px`、松手写入 `["s3","s2","s1"]`，`pe` 为空。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.89`').join('最新 `0.8.90`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
