import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b860 · ').join('b861 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.61'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.60`').join('最新 `0.8.61`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.61`：按用户要求**不改卡片比例**，改为收窄侧栏。撤销 0.8.60 的「卡片填满槽位」，` .statusRailCard` 恢复 `width: var(--rail-card-w)`；`.statusRailSlot` 改 `display:flex; justify-content:center`，多余宽度两侧平分（不再贴左）；面板宽度公式去掉多余的 `+38px`：`--rail-w: calc(var(--rail-card-outer) + var(--rail-pad) * 2)`。实测：面板 308 → **270**，列表内边距 10，槽位 250，卡片 250（自然宽度，未拉伸、无裁切）。毛玻璃保持不变（68% 半透明 + `blur(14px) saturate(1.15)`）。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
