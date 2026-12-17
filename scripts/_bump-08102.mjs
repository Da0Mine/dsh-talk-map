import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b901 · ').join('b902 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.102'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.102`：**外侧栏拖不动的真因找到**——用户关掉美化皮肤后仍拖不动，排除皮肤。查 `git diff e9d1b5d(0.8.88) HEAD` 发现：0.8.89 的脚本给**两处**拖拽源（主队列卡 + 「最近的任务」卡）都加了 `pointerEvents: none`，0.8.90 的修复只删掉了主队列那处（commit 7a1f157 的 diff 只有 `queueDrag` 一行），「最近的任务」卡的 `pointerEvents: none` 一直留到现在。被拖源一旦 `pointer-events:none`，Chromium 会中断拖拽 → 「怎么拖都拖不动」；地图内侧栏用指针模式、宿主原生行都不受影响，与用户现象完全吻合。已删掉 `recentDrag` 那处。`probe 151/151`；MapCanvas L1303 还有一处 pointerEvents:none 是文件夹框体（非拖拽源，保留）。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.101`').join('最新 `0.8.102`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
