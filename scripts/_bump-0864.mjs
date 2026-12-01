import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b863 · ').join('b864 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.64'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.63`').join('最新 `0.8.64`')
const entry = [
  '## 已完成',
  '',
  '- 2026-12-01 `0.8.64`：**开图卡顿**三项优化（用户报"打开地图后卡几秒才丝滑"）：① `onlyRenderVisibleElements` 阈值 120 → **30**（他的板子 106 张，正好卡在阈值下面，等于全量渲染每个节点和每层辉光）；② 自动同步（可能一次创建几十张卡）从"首屏同一次提交"改为 **requestIdleCallback 延后到首帧之后**（`timeout: 900`，无该 API 时 120ms 兜底）；③ 节点组件 `sessionCard` 用 `memo(...)` 包一层——预览/灯状态每变一次曾经把 100 张卡全部重渲染，React Flow v12 没有节点级 memo。验证：`probe 151/151`；离线用 mock API 灌 106 张卡后 `__harness.open()` 打开，节点 11 个（夹具只有 11 个真实会话，其余卡被 visibleCards 过滤）、长任务 0、无 pageerror。**注**：离线无法复现他的 106 张真实板子，上述为针对性改动，需他实测确认。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
