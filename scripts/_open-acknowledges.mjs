import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')

// 点击卡片 = 打开会话 = 已经读过。原来这里调 forget()（"会话没了/归档"的语义），
// 手动标记被 0.8.55 保护后，就再也没人能清掉它。
const before = t.split('sessionActivity.forget(row.sessionId)').length - 1
t = t.split('sessionActivity.forget(row.sessionId)').join('sessionActivity.acknowledge(row.sessionId)')
fs.writeFileSync(f, t, 'utf8')
console.log('侧栏打开会话改为 acknowledge，替换', before, '处')
