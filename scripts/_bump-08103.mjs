import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b902 · ').join('b903 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.103'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.103`：**恢复「跟手 + 隐藏原生 ghost」**（0.8.89/0.8.90 的做法）。0.8.102 修掉 recent 列表残留的 `pointer-events:none` 后拖拽恢复，但卡片原地不动、只有浏览器虚影跟着跑（该症状 0.8.88 出现过）。改回：`overHtml` 里 `setOffsetY(event.clientY - dragRef.current.startY)`（被拖卡 transform 跟随指针，0.8.89 引入）；`beginHtml` 里恢复 `setDragImage(1×1 透明 Image 挂 body，下一拍 remove)` 抑制浏览器虚影。两处配合：卡片自己动 + 没有第二份 ghost。离线真鼠标回归：`s2 translateY(120px)`、`s3 -110px`、`stored ["s3","s2","s1"]`；`probe 151/151`。注意：0.8.89 当时拖不动其实是两处 `pointer-events:none` 的锅（已在 0.8.90/0.8.102 清掉），不是这两个改动的锅。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.102`').join('最新 `0.8.103`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
