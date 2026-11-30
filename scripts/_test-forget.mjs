import fs from 'node:fs'
const f = 'test/unread-mainview.test.mjs'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('forget 不清手动标记')) {
  t = t.replace(
    `sessionActivity.acknowledge('a')      // 真正打开它才释放`,
    `// forget（侧栏卡片点击 / 会话移除）不该清掉手动标记
sessionActivity.forget('a')
const afterForget = sessionActivity.isFinished('a')
sessionActivity.acknowledge('a')      // 真正打开它才释放`,
  )
  t = t.replace(
    `console.log(JSON.stringify({ rightAfter, afterTwoObserves, afterHostFlip, manual, afterAck }))`,
    `console.log(JSON.stringify({ rightAfter, afterTwoObserves, afterHostFlip, afterForget, manual, afterAck }))`,
  )
  t = t.replace(
    `const ok = rightAfter === true && afterTwoObserves === true && afterHostFlip === true && manual === true && afterAck === false`,
    `const ok = rightAfter === true && afterTwoObserves === true && afterHostFlip === true && afterForget === true && manual === true && afterAck === false // forget 不清手动标记`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('单测补 forget 断言')
}
