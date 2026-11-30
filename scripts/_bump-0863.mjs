import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b862 · ').join('b863 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.63'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.62`').join('最新 `0.8.63`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.63`：① **留出余地**：0.8.62 把侧边距压到 4px，卡片圆角在面板圆角处溢出；现改左右各 12px，面板 = 卡 250 + 24 + 1px 右边线 = **275**（`--rail-pad: 12px`，`--rail-w` 里补 `+1px` 容纳展开时的右边线）。实测：面板 275 / 槽位 250 / 卡片 250，不再溢出。② **描边只留右侧**：去掉整圈 `outline`（之前连顶边、左边都描了），改为 `border-right: 1px solid rgba(255,255,255,.28)` + `box-shadow: 12px 0 28px -10px rgba(255,255,255,.24)`——正 x 偏移加负 spread，光晕只在与地图接壤的那一侧；`railEdgeGlow` 900ms 缓慢亮起，收起时无边框无光晕。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
