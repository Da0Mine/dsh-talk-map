import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')
// 清除 readOverride 的唯一时机是"这轮又跑起来了"；宿主 unread 变 false 也清掉，
// 会让下一次 tick 的 true 立刻把手动标记重新导入（点开→清掉→一秒后又回来）。
const before = t
t = t.replace(/\n *if \(unread === false\) readOverride\.delete\(sessionId\)/, '')
if (t === before) console.log('未找到该行，检查一下')
else console.log('已移除 unread===false 时清除 readOverride')
fs.writeFileSync(f, t, 'utf8')
