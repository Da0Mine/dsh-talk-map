import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b845 · ').join('b846 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.46'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.45`').join('最新 `0.8.46`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.46`：**终于验证到外侧栏**。① 先解决"没法验证"：`SidebarQueue` 只由 `MapToggleButton` 在 `wide` 时挂载，而 `wide` 只由宿主传入，离线 harness 永远拿不到 → 加测试钩子 `?queue=1` 强制宽侧栏，外侧队列从此可离线挂载（`scripts/_queue-harness-check.mjs` 显示 8 个节点、3 张卡）。② 由此抓出两个真 bug：(a) 真正的 `lampOf` 在 `SidebarQueue.tsx` 里，只有 5 个参数，前几版我改的是 `recent-tasks.ts` 里的同名/不存在函数——所以 `manualUnread`/`forcedRead` 从来没生效；(b) `acknowledge` 里 `readOverride.add` 写在 `hadOverride` 计算之前 → `hadOverride` 恒 false，且宿主侧 unread 时 `finished.delete` 返回 false → **不 publish**，UI 永远不更新。两处已修：`lampOf` 加 `manual`/`forcedRead` 两参并参与判定；`acknowledge` 先算 `hadOverride` 再改集合。③ 实测（无头 Edge，外侧队列）：待查看行右键标为未读 → 该行 `Done` 消失、`done 1 → 0`、存储 `finished` 清空。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
