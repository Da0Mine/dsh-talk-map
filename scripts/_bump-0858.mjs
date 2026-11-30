import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b857 · ').join('b858 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.58'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.57`').join('最新 `0.8.58`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.58`：① **修 0.8.57 引入的"侧栏与跳转按钮一起消失"**：0.8.57 让 `hydrate()` 在清理子代理后直接 `persist()` —— 那是在**模块求值阶段**写 localStorage，宿主早期启动时抛错会让整个插件条目激活失败，于是队列、地图按钮、设置页全部不见。改为：`hydrate` 不再写盘（下一次真实变更时才存），整个调用包 `try/catch`，坏存储也绝不阻止插件激活。② **地图内层侧栏去液态玻璃**（用户要求）：`.statusRailPanel` 去掉 `backdrop-filter: blur(10px)`、背景改纯色 `var(--dsw-alias-bg-elevated)`；收起拉手同样纯色；粘性栏头去掉半透明+模糊。仅保留两处对话框遮罩的 `blur(2px)`（一次性遮罩，不常驻）。probe 151/151、两个单测通过、离线 `?queue=1` 队列与「对话地图」按钮均正常渲染（errs 为空）。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
