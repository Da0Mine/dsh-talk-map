import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b827 · /g, 'b828 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.28'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.27`', '最新 `0.8.28`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.28`：① **两侧栏共用一份排序配置**：新增 `src/client/shared-order.ts`（`dsh.talk-map.order.v1`，`get/subscribe/set/update`，`useSyncExternalStore` 快照按引用比较）。此前内侧持久化 `status-rail.order.v1`、外侧只是内存数组（重启即失），所以两边顺序天然不同且重启后错乱；现在都读写同一份。② **查看中会话置顶没生效**的原因：判定用的是 `currentSessionId()`，它只在"从某个对话进入地图"时有值；改为优先 `mainViewSessionId`（宿主 `retainedBy.mainView > 0`），`currentSessionId()` 作兜底，两侧栏一致。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
