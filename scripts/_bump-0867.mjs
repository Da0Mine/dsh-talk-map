import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b866 · ').join('b867 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.67'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.66`').join('最新 `0.8.67`')
const entry = [
  '## 已完成',
  '',
  '- 2026-12-03 `0.8.67`：修「右键标为待查看后，真去查看它、样式却不消失」。两处原因：① 外侧栏卡片点击处理器调的是 `sessionActivity.forget()`（语义是"会话没了/归档"），而 0.8.55 让 forget 保留手动标记 → 打开会话这条"读过了"的路径根本没清标记。改为主调用 `acknowledge()`（三处：队列行 click / keydown / 最近行 click），与地图里 `openSession` 一致。② `observe` 里"宿主 unread 变 false 时清 `readOverride`"这条会让下一次 tick 的 unread=true 立刻把手动标记重新导入（点开→清掉→一秒后又亮）。现在只有「这轮又跑起来」才解除 readOverride。验证：加测试探针（仅 `?queue=1` 生效）`window.__activity` 暴露 finished/manualUnread/readOverride/lastUnread；离线精确点击被标记的那张卡：`finished/mаnual` 由 `[s5]` 变空、`readOverride=[s5]`、存储 `finished: {}`。`probe 151/151`、两个 unread 单测通过。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
