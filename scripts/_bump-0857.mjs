import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b856 · ').join('b857 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.57'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.56`').join('最新 `0.8.57`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.57`：① **恢复"切回即读"语义**：0.8.51 为了让"边看边标记"留得住，把 `cameBackToIt` 一并关了，结果切走再切回来也清不掉标记。现在用"标记时的观看者"区分两种情形——`markFinished` 记下 `markedViewer`，`markViewing` 只在**切回该会话**（`markedViewer === id` 且不是重复上报）时释放；地图关闭、无观看者时打的标记不受影响。② **清理子代理历史**：`isSubagentId()`（`mnemon-run` / `subagent-` 前缀）在 `hydrate()` 与 `persistUnsafe()` 两处剔除，启动时若清理过会立刻回写；`finished` 从 500+ 条回落到真实会话量，配额压力解除。单测更新：`afterSwitchBack=false`（切回应释放）、`afterForget=true`、`afterHostFlip=true`；probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
