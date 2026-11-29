import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b835 · /g, 'b836 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.36'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.35`', '最新 `0.8.36`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.36`：① 修「查看中标签停在第一张卡、切几次都不动」：外侧解析顺序里 `lastOpenedSession()` 排第一，而它只在地图打开期间被写入，地图一关就冻结——正是"卡在第一次看的会话"。改为 `currentSessionId()` → 主视图保留 → `lastOpenedSession()`（与内侧同序）。② 加一行**临时诊断**（队列标题下方小字）：`view:<id前8位> rows:<索引> recent:<索引> n:<队列数>/<最近数>`，用来把"置顶到底走到哪一步"变成可读事实。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
