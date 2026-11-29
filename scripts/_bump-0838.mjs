import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b837 · /g, 'b838 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.38'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.37`', '最新 `0.8.38`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.38`：删掉临时诊断行与「查看中」标记（含 i18n 键 `statusRail.viewing` 与 `.statusRailViewing` 样式）。置顶与拖动在 0.8.37 之后已确认正常，功能保留、标记移除。probe 150/150；GitHub 无线程新动态（#3/#6 仍 open，最近外部活动为 11-26 的 #7，已由我们回复关闭）。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
