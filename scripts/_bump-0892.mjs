import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b891 · ').join('b892 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.92'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-15 `0.8.92`：拖工作区框**剩余闪烁**——拖拽期间冻结折叠集合。0.8.70 起折叠进堆叠的卡片不进节点模型，而拖框时 `foldedCards`/`foldedSet` 每帧重算（成员随框移动进出格位），卡片被反复卸载/重挂 → 闪。现加 `effectiveFolded`：`liveFrame !== null || draggingCardId !== null` 时沿用拖拽开始那一帧的 `foldedSet`（ref 快照），松手后恢复实时计算；`cardNodes` 的过滤改用 `effectiveFolded`。另外说明：上一轮的离线「复现不了」结论不可靠——那次拖框其实被相邻框挡住弹回、框没移动；离线只有 11 卡，仍无法复现 100+ 卡场景。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.91`').join('最新 `0.8.92`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
