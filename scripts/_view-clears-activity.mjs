import fs from 'node:fs'
const f = 'scripts/_view-clears-mark.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const afterClick = { clicked, harnessKeys, immediate, later: await marked(),`,
  `const activity = await page.evaluate(() => {
  const a = window.__activity
  if (a === undefined) return null
  const dump = (set) => [...set]
  return {
    finished: dump(a.finished),
    manual: dump(a.manualUnread),
    forced: dump(a.readOverride),
    unread: Object.fromEntries(a.lastUnread),
  }
})
const panel = await page.evaluate(() => window.__harness?.panelState?.() ?? null)
const afterClick = { clicked, panel, activity, immediate, later: await marked(),`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('测试输出内部集合')
