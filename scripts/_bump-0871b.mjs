import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b870 · ').join('b871 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.71'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

const entry = [
  '- 2026-12-14 `0.8.71`：地图卡片菜单与侧栏卡片菜单都加了**「复制会话 ID」**。新增 `src/client/clipboard.ts`：优先 `navigator.clipboard.writeText`，不可用或失败时回退到 textarea + `document.execCommand`；`MenuIcons.tsx` 新增 `copy` 图标；文案 `menu.copySessionId` / `copy.sessionIdDone`。地图侧在 `MapCanvas` 卡片菜单「重命名」之前插入，复制后 `showToast`；侧栏在 `rail-menu`「查看摘要」之后插入，复制后 `flash`。验证（无头 Edge，stub clipboard）：地图卡片菜单命中，点击后 copied = 该卡 sessionId（s1）；侧栏卡片菜单命中，点击后 copied = s2 且出现「已复制会话 ID」；`probe 151/151`。',
].join('\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.70`').join('最新 `0.8.71`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
