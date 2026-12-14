import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b878 · ').join('b879 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.79'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.79`：两个「动手前就该排掉」的可疑点一起改。① `dsh.client.inject` 从 `["@deepseek-ai/dsh-client-ui-slots"]` 改成 **`[]`**：0.3 的 loader 里这个字段指的是**客户端模块 id**，写错会让本插件模块永远等不到依赖 → 模块不执行（崩溃日志一个字节都没有，正是这个症状）。② 停用 `installRemoteEntryHiding()`：它往 `<head>` 注入 `.dshRemoteSidebarEntry{display:none!important}`，是插件里唯一会动宿主 DOM 的代码；该 class 来自 `ds-harness-remote`，一旦上游改结构就是「隐藏一大片」的风险。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.78`').join('最新 `0.8.79`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
