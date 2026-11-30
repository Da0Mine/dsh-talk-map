import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

t = t.replace(
  `        const readElsewhere = previousUnread === true && unread === false`,
  `        // Same for the Host's own flag: while a hand-made mark is present it is authoritative.
        const readElsewhere = !manualUnread.has(sessionId)
          && previousUnread === true && unread === false`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('readElsewhere 同样不释放手动标记')

// 单测补一段：宿主 unread true→false 也不再抹掉手动标记
{
  const p = 'test/unread-mainview.test.mjs'
  let u = fs.readFileSync(p, 'utf8')
  u = u.replace(
    `sessionActivity.acknowledge('a')      // 真正打开它才释放`,
    `// 宿主侧 completionUnread true→false 也不该抹掉手动标记
const unreadStatus = new Map([['a', { completionUnread: true }]])
sessionActivity.observe(unreadStatus, mainView)
sessionActivity.observe(new Map([['a', { completionUnread: false }]]), mainView)
const afterHostFlip = sessionActivity.isFinished('a')
sessionActivity.acknowledge('a')      // 真正打开它才释放`,
  )
  u = u.replace(
    `console.log(JSON.stringify({ rightAfter, afterTwoObserves, manual, afterAck }))`,
    `console.log(JSON.stringify({ rightAfter, afterTwoObserves, afterHostFlip, manual, afterAck }))`,
  )
  u = u.replace(
    `const ok = rightAfter === true && afterTwoObserves === true && manual === true && afterAck === false`,
    `const ok = rightAfter === true && afterTwoObserves === true && afterHostFlip === true && manual === true && afterAck === false`,
  )
  fs.writeFileSync(p, u, 'utf8')
  console.log('单测已扩展')
}
