import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b894 · ').join('b895 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.95'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-15 `0.8.95`：地图内侧栏卡片「消失、空白补位还在、过会儿又出现」+ 拖画布偶发。离线无复现：harness 里地图 rail 3 张卡、59 帧采样（含开图后与平移画布）队列数恒 3、文本长度恒 17、高度恒 126，无空帧。做了低风险兜底：StatusRail 指针拖拽与 reorder 指针模式在 `pointermove` 见 `event.buttons === 0`（pointerup 丢失：被别的 capture 抢走 / 窗口外松手）就立即结束手势 —— 拖拽中的槽位是隐藏占位（ghost slot），手势卡住正是「卡不见、位置还在、下次交互才回来」。`probe 151/151`。仍等用户截图确认空的是槽位还是内容。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.94`').join('最新 `0.8.95`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
