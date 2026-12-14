import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b887 · ').join('b888 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.88'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.88`：修「改成原生拖拽后无法排序」。两个原因都是我在 0.8.87 引入的：① hook 里每帧执行 `dragRef.current = drag`，在 dragstart 与第一次 dragover 之间用**过期的 null** 覆盖了 startAt 刚写入的状态 → `overHtml` 一律 `if (dragRef.current === null) return`（临时打点确证：`start:s2` 后全是 `over:nostate`）；改为只在 startAt / finish / endHtml 写这个 ref。② 恢复的指针模式 effect 也挂在原生拖拽上——**原生拖拽会触发 `pointercancel`**，于是手势在第一次 dragover 就被 `finish()` 清掉；`DragState` 新增 `source: pointer | html`，指针 effect 只处理 `source === \'pointer\'`。实测（真鼠标拖拽）：拖起时 `zIndex:3`、被让位的 s3 `translateY(-110px)`、松手写入 `["s3","s2","s1"]`。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.87`').join('最新 `0.8.88`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
