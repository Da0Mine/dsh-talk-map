import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b917 · ').join('b918 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.118'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-21 `0.8.118`：**「最近的任务」标题下面离卡片还远（8px）**——0.8.117 只取消了标题**上面**的 list gap（margin-top 负值），**下面**的 gap 没动。改：`.statusRailRecentHead` `margin: -6px 2px -6px`、`.sidebarQueueRecentHead` `margin: -4px 2px -4px`。harness 实测（`scripts/_rail-recent-kids.mjs`，预置 localStorage history 让 recent 出现）：末卡 bottom=304 / 标题 top=306（上 2px），标题 bottom=324 / 下一卡 top=326（下 2px）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.117`').join('最新 `0.8.118`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
