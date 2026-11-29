import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b842 · ').join('b843 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.43'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.42`').join('最新 `0.8.43`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.43`：① **标记没反应的真正原因**：`lampOf` 里有「主视图 = 已读」规则（`if (!isMain && ...)`），你正在看的会话被判成主视图 → 永远不出「待查看」灯。新增 `manualUnread`（手动标记集合）并让它在 `lampOf` 中**优先于**该规则。② 菜单项改为**双向**：已处于待查看时显示「标为已读」，点它走 `acknowledge` 并写入 `readOverride`（宿主仍报 unread 也不再回填，`forcedRead` 快照让两侧灯立刻消失）；未标记时显示「标为待查看」。③ 棋盘卡片菜单（`MapCanvas` 的 `ContextMenu`）与两侧栏的 `RailCardMenu` 都支持该切换，形态由渲染出的灯（`glowOf === done` / `row.lamp === 'done'`）决定，不依赖可能错位的存储读取。probe 151/151（含新增「标为已读 → 待查看消失」用例），`test/unread-lazy.test.mjs` 通过。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
