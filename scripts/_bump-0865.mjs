import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b864 · ').join('b865 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.65'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.64`').join('最新 `0.8.65`')
const entry = [
  '## 已完成',
  '',
  '- 2026-12-01 `0.8.65`：**拖动卡顿的真正原因**——`MapCanvas` 顶层用了 `useViewport()`，视口每变一帧就把整个画布组件重渲染一次（100+ 卡片时拖动必然卡）。`camera` 其实只被预览轮询用来判断"卡片是否在屏"，于是改成：`cameraRef` + ReactFlow 的 `onMove` 每帧写 ref（不触发渲染），父组件不再订阅视口。实测（无头 Edge，`?queue=1` 关闭状态、11 个节点夹具）：连续 30 步拖拽平移期间 **长任务 0 个**、渲染帧 67；`probe 151/151`。与 0.8.64 的三项（虚拟化阈值 30 / 自动同步延后 / 卡片 memo）叠加。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
