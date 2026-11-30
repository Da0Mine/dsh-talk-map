import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b859 · ').join('b860 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.60'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.59`').join('最新 `0.8.60`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.60`：① **毛玻璃恢复**（用户要求），但只用 CSS：`.statusRailPanel` = `color-mix(in srgb, #14161c 68%, transparent)` + `backdrop-filter: blur(14px) saturate(1.15)`；不做 SVG 位移滤镜（那才是被删的昂贵部分）。计算样式复核：`backdropFilter: blur(14px) saturate(1.15)`、背景 68% 半透明。② **修卡片错位**：`.statusRailCard` 原来写死 `width: var(--rail-card-w)`（224 内容宽），比槽窄就左对齐留白、比槽宽就被面板 `overflow:hidden` 裁掉——控制台量到 card 250 / slot 288。改为 `width:100%; max-width:100%; box-sizing:border-box`，并给 `.statusRailSlot` 加 `width:100%`；复测 card=288=slot。侧栏队列的 `.sidebarQueueCard` 早已是 100%，未受影响。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
