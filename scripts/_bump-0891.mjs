import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b890 · ').join('b891 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.91'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.91`：修「拖动工作区时整个地图一闪一闪消失」。移除了 0.8.64 引入的 `onlyRenderVisibleElements`（>30 卡开启）：拖工作区框时 React Flow 每帧重算可见性，把大批节点卸载/重挂，整块板子就闪；当初开它时用户就反馈"没区别"，收益未证实，直接去掉。离线（11 卡）拖框采样 75 帧节点数恒为 11，复现不了闪烁，故为假设级修复，待用户实机确认。`probe 151/151`。备选嫌疑：拖框时 `foldedSet` 若每帧变化（成员卡被折进堆叠再展开），0.8.70「折叠卡片不进模型」也会造成同样的消失-重现。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.90`').join('最新 `0.8.91`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
