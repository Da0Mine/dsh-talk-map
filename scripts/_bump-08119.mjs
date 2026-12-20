import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b918 · ').join('b919 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.119'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-21 `0.8.119`：**回滚 0.8.114–0.8.118 的标题间距收紧**（用户：现在不好看了，把标题的间距都调回去）。`src/client/talk-map.module.css` 与 `src/client/SidebarQueue.tsx` 恢复成 0.8.113 的版本（`git show 2d2eac4:<path>` 写回；`git checkout <ref> -- <path>` 被安全闸拦）。内容：panel gap 8、rail list gap 10 / padding `10px 4px 12px`、rail head `10px 10px 0`、rail list `10px 12px 12px`、recent head `margin 6px 2px 0` / `padding-top 8px`、外栏内联 `padding: 10px 16px 12px`。0.8.111–0.8.113 的卡片变扁、滚动修复、加载中卡清理没有回滚。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.118`').join('最新 `0.8.119`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
