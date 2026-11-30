import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b861 · ').join('b862 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.62'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.61`').join('最新 `0.8.62`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.62`：① 再收窄：列表内边距 10 → 4、`--rail-pad` → 4，面板 270 → **258**（恰好卡 250 + 8）；`.statusRailCard` 加 `flex: none` 防止被 flex 压窄（之前面板变窄时卡片被挤到 238）。② **卡片比例与地图卡一致**：删掉 `.statusRailCard` 的 `min-height: 84px` 覆盖，沿用 `.card` 的 224×104 基准；实测卡片 250×126，与地图 100% 缩放下同尺寸。③ **展开时的白光描边**：`.statusRail[data-open="1"] .statusRailPanel` 加 `outline: 1px solid rgba(255,255,255,0.3)` + `animation: railEdgeGlow 900ms cubic-bezier(.22,.61,.36,1) both`（从 0.06 内描边/无外发光 缓慢过渡到 0.34 内描边 + 22px/52px 白色光晕），收起状态不带动画也不发光。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
