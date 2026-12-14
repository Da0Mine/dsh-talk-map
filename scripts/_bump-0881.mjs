import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b880 · ').join('b881 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.81'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.81`：客户端错误不再被静默吞掉——`ErrorBoundary` 从 `render: null` 改成渲染一行红字 `[talk-map] <label> 渲染失败：<message>`（≤300 字符、可滚动）。背景：0.8.79 之后按钮已回来了，但队列仍不显示，而 `%TEMP%\\dsh-talk-map-client.log` 仍是空的（说明 POST 上报没到宿主或路由未注册），渲染器 console 我这边读不到，只能把错误显示到界面上让用户截图。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.80`').join('最新 `0.8.81`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
