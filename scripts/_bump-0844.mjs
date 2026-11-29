import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b843 · ').join('b844 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.44'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.43`').join('最新 `0.8.44`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.44`：① 菜单名称按用户要求回退成「标为未读」（含 toast「已标为未读」），不再随状态改名；方向改为**点击时判定**（`glowOf(card.sessionId) === done` 则清除、否则标记），避免渲染期快照过期。② 找到「标了没反应」的另一半原因：`recent-tasks` 生成的条目**从不带 lamp**，所以卡片位于「最近的任务」时标记没有任何可见变化。新增 `isDone` 输入（两侧传 `finished`/`finishedById`），条目带 `lamp: done`，外侧最近行补画 chip（内侧 renderCard 已支持）。③ 实测（无头 Edge 独立脚本 `scripts/_unread-probe.mjs`）：无灯卡 → 标为未读后 `chip=done`、存储含该 id；再点一次 → `chip=null`、存储清空。probe 151/151（第二个用例改为存储层断言，避免坐标漂移干扰）。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
