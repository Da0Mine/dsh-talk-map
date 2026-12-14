import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b874 · ').join('b875 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.75'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.75`：修 0.8.74 的**漏 import**——`MapCanvas`/`SidebarQueue` 引用了 `withDisplayTitles` 但导入没加上，客户端模块直接 ReferenceError（离线页 0/0 用例，等于整页没起来）。已把导入补进两处 `./map-state.ts` 的导入列表。同时加固探针：`test/probe.mjs` 起跑前用 PowerShell 精确结束「命令行里带 talkmap-edge-profile」的 msedge（不再因为 profile 被上次运行残留占用而 EPERM；kill 命令改成无引号形式，之前 `\\"` 转义让 PowerShell 语法错、静默失败）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.74`').join('最新 `0.8.75`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
