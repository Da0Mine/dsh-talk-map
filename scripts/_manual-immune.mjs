import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 手动标记不能被 "开过地图又回到它" 释放 —— 正在看的会话恰好满足这个条件，
// 于是"给当前会话标为未读"必然当场被吃掉。
t = t.replace(
  `        const cameBackToIt = (row?.retainedBy?.mainView ?? 0) > 0
          && (markedEpoch.get(sessionId) ?? panelEpoch) < panelEpoch`,
  `        // A hand-made mark is released only by opening the conversation again or by marking it
        // read — never by "the map was reopened while it happened to be the main view", which is
        // exactly the state you are in when you mark the conversation you are looking at.
        const cameBackToIt = !manualUnread.has(sessionId)
          && (row?.retainedBy?.mainView ?? 0) > 0
          && (markedEpoch.get(sessionId) ?? panelEpoch) < panelEpoch`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('cameBackToIt 不再释放手动标记')
