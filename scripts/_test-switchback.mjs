import fs from 'node:fs'
const f = 'test/unread-lazy.test.mjs'
let t = fs.readFileSync(f, 'utf8')

t = t.replace(
  `sessionActivity.markViewing('b')                    // 切走
sessionActivity.markViewing('a')                    // 切回：不再因此释放
sessionActivity.observe(status, summaries)
const afterSwitchBack = isUnread()`,
  `sessionActivity.markViewing('b')                    // 切走
sessionActivity.markViewing('a')                    // 切回 = 重新看过 → 释放
sessionActivity.observe(status, summaries)
const afterSwitchBack = isUnread()`,
)
t = t.replace(
  `const ok = afterMark === true && afterRepeat === true && afterSwitchBack === true && afterReturn === false`,
  `const ok = afterMark === true && afterRepeat === true && afterSwitchBack === false && afterReturn === false`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('单测期望已改：切回应释放')
