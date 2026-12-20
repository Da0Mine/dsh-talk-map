import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b915 · ').join('b916 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.116'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-21 `0.8.116`：**外栏没跟上**——`SidebarQueue` 的列表用内联 `style={{ padding: \'10px 16px 12px\' }}`，0.8.114/0.8.115 的 CSS padding 改不动它（实测外栏 head→首卡仍 10px）。改内联为 `0 16px 8px` → 外栏 head 底→首卡 0px（`scripts/_sidebar-measure.mjs`）。内栏 0.8.115 实测已是 0（`scripts/_rail-measure.mjs`）。两栏现一致。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.115`').join('最新 `0.8.116`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
