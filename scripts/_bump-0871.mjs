import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b870 · ').join('b871 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.71'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.70`').join('最新 `0.8.71`')
const entry = [
  '- 2026-12-14 `0.8.71`：地图卡片菜单与侧栏卡片菜单都加了**「复制会话 ID」**（对应原生会话的同类能力）。新增 `src/client/clipboard.ts`（`navigator.clipboard.writeText` 优先，失败/不可用回退 `textarea + execCommand('copy')`）；`MenuIcons.tsx` 加 `copy` 图标；文案 `menu.copySessionId` / `copy.sessionIdDone`。地图侧 `MapCanvas` 卡片菜单在「重命名」前插入，复制后走 `showToast`；侧栏 `rail-menu` 在「查看摘要」后插入，复制后走 `flash`。验证（无头 Edge，stub `navigator.clipboard`）：地图卡片菜单命中项、点击后 `copied = s1`（该卡 sessionId）；侧栏卡片菜单命中项、点击后 `copied = s2` 且页面出现「已复制会话 ID」；`probe 151/151`。',
].join('\n')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
