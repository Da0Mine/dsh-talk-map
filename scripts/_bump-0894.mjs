import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b893 · ').join('b894 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.94'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-15 `0.8.94`：**每 0.几秒闪一次（只有地图黑、顶栏正常）**——`measured` 丢失导致虚拟化自振荡。`liveNodes` 每次状态 tick（预览/状态轮询）重建：新节点对象不带 `measured`（尺寸由 RF 的 ResizeObserver 写在节点上），居中没有尺寸 → `onlyRenderVisibleElements` 判它出视口 → 卸载 → 永远没机会再测 → 0.几秒后另一个 tick → 又挂上 → 循环闪。改：`measuredRef` 在 `onNodesChange` 记下 `dimensions`（remove 时删），重建节点时用 `measuredOf(id)` 把 `measured` 带回去（卡片 / 工作区框 / 堆叠格三处）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.93`').join('最新 `0.8.94`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
