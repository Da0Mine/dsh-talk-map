import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b829 · /g, 'b830 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.30'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.29`', '最新 `0.8.30`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.30`：临时置顶一直不生效的原因：观看者判定拿不到当前会话。宿主 `SessionListState` 其实直接带 `current`（`dsh.ts` 契约里就有），而之前只用 `currentSessionId()`（仅"从对话进入地图"时有值）和 `retainedBy.mainView`。改为优先级 `sessions.current → retainedBy.mainView → currentSessionId() → lastOpenedSession()`（本插件自己记录最近一次打开的会话，`map-state` 新增 `rememberOpenedSession/lastOpenedSession`，`openRailCard` 里写入）。另外把置顶规则做成单元测试 `test/recent-promoted.test.mjs`：`plain=[b,a]`、`promoted=[x,b,a]`、已在队列时 `=[b,a]`，全部通过；probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
