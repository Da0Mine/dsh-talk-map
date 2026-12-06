import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b867 · ').join('b868 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.68'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.67`').join('最新 `0.8.68`')
const entry = [
  '## 已完成',
  '',
  '- 2026-12-06 `0.8.68`：针对"开图后几秒内点击卡片完全没反应"——根因是**一次性挂载**：100+ 张卡在同一次 commit 里全部 mount（每张都有辉光/图标/事件），主线程被占住 1–2 秒，这期间输入事件排不上队。改成分页挂载：首帧只挂 `BOOT_NODE_PAGE = 24` 张，其余每次空闲帧（`requestIdleCallback`，兜底 120ms 定时器）补 `BOOT_NODE_STEP = 40` 张，直到全部就位；`isSelecting` 冻结快照的逻辑不变。卡片 ≤24 时行为与之前完全一致（`probe 151/151` 未受影响），板子大时首帧可交互。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
