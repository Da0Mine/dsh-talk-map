import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b858 · ').join('b859 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.59'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.58`').join('最新 `0.8.59`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.59`：**真正的液态玻璃找到了**。0.8.58 只删了 CSS 的 `backdrop-filter: blur()`，用户看仍有玻璃感——用无头 Edge 读计算样式才发现面板实际是 `backdropFilter: url("#dsh-talk-map-liquid-glass-1")`：`liquid-glass.ts`（EchoMusic echo-liquid-glass 的移植）往 SSR 里插 SVG `feTurbulence + feDisplacementMap` 滤镜并在 `StatusRail` 挂到面板与拉手上，每帧对整个背板做位移折射。改法：删掉 `StatusRail` 里两处 `installLiquidGlass()` 调用，模块文件移入回收区（batch `20261130T101827459Z-ff4a`），面板改纯色。复测计算样式：`background: rgb(20,22,28)`、`backdropFilter: none`、只余 1px 内描边；bundle 从 839.5 kB 降到 829.1 kB。另外把 `.statusRailPanel` 那条 26px/64px 的白色 inset 洗白改成 1px 细边（那是"薄雾感"的另一来源）。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
