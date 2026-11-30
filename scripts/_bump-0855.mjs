import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b854 · ').join('b855 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.55'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.54`').join('最新 `0.8.55`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.55`：b853 的释放打点点名 `release forget` —— 元凶是 `forget()`：它被侧栏卡片点击（`forget(row.sessionId)` 后打开会话）和会话移除路径调用，代表"会话没了/归档"，却被写成了"把标记全清"。改法：`forget()` 遇到 `manualUnread` 里的 id 直接返回（日志 `keep forget …`），**手动标记只由 `acknowledge()` 释放**（打开该对话 / 右键再点一次）。0.8.54 里那个基于时间的 `menuJustClosed` 守卫已撤销 —— 它把正常点开卡片也拦了，probe「点开该会话」直接失败，说明它是错误假设。证据：单测新增 forget 断言（`afterForget=true`，`acknowledge` 后 false）、离线 `?queue=1` 真实队列（菜单点击后再向卡片补发 click）`manual(1): s6` 保持、`rows` 出现 `s6 → done`；probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
