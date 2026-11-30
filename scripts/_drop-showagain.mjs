import fs from 'node:fs'

// 1) 取消"再次显示就释放"的规则：它把"边看边标记"直接抹掉（面板里 manual 一直是 0）
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `        // Lazy release: the conversation has been shown again since it was marked unread.
        const shownAgain = (viewedAt.get(sessionId) ?? 0) > (markedView.get(sessionId) ?? 0)
        const readElsewhere = previousUnread === true && unread === false`,
    `        // Released by real reading only: the Host flipped unread→read, the map was reopened onto
        // it, or the user marked it read. A plain "it is on screen again" must NOT clear it — that
        // rule wiped the mark the instant it was made for the conversation being viewed.
        const readElsewhere = previousUnread === true && unread === false`,
  )
  t = t.replace(
    `        if (readElsewhere || cameBackToIt || shownAgain) {`,
    `        if (readElsewhere || cameBackToIt) {`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('shownAgain 规则已移除')
}

// 2) 单测跟着改：切走再切回不再自动释放，改为"打开会话(acknowledge)才释放"
{
  const f = 'test/unread-lazy.test.mjs'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `sessionActivity.markViewing('b')                    // 切走
sessionActivity.markViewing('a')                    // 切回 = 重新看过
sessionActivity.observe(status, summaries)
const afterReturn = isUnread()`,
    `sessionActivity.markViewing('b')                    // 切走
sessionActivity.markViewing('a')                    // 切回：不再因此释放
sessionActivity.observe(status, summaries)
const afterSwitchBack = isUnread()
sessionActivity.acknowledge('a')                    // 真正打开/标为已读才释放
sessionActivity.observe(status, summaries)
const afterReturn = isUnread()`,
  )
  t = t.replace(
    `console.log(JSON.stringify({ afterMark, afterRepeat, afterReturn }))
const ok = afterMark === true && afterRepeat === true && afterReturn === false`,
    `console.log(JSON.stringify({ afterMark, afterRepeat, afterSwitchBack, afterReturn }))
const ok = afterMark === true && afterRepeat === true && afterSwitchBack === true && afterReturn === false`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('单测已更新')
}
