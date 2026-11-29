import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b825 · /g, 'b826 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.26'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.25`', '最新 `0.8.26`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.26`：修「重启后最近任务只剩几条」。0.8.24 为了过滤 Mnemon 子代理，把合成条目收紧成"必须在 `sessions.byId` 里"——而重启后 `sessions.ids` 只含**当前工作区**的会话，于是大部分历史被误杀。改法：① 合成条目**允许列表里暂时没有的会话**（只有能拿到 summary 时才校验 `origin/blank`），归档过滤保留；② 从源头处理子代理：`session-activity` 写完成历史时跳过 `row.origin === "subagent"` 的会话，以后不再污染历史。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
