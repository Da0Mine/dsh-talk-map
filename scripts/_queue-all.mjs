import fs from 'node:fs'
const f = 'scripts/_queue-unread-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const before = await snapshot()`,
  `const all = await page.evaluate(() => {
  const root = document.querySelector('[data-talkmap-queue-root]')
  if (root === null) return null
  return [...root.querySelectorAll('.tm_card')].map(n => ({
    lamp: ['Waiting', 'Running', 'Error', 'Done'].find(k => n.className.includes('tm_cardLamp' + k)) ?? 'none',
    text: (n.textContent ?? '').slice(0, 24),
    inRecent: n.closest('[class*="Recent"]') !== null,
  }))
})
console.log('ALL', JSON.stringify(all, null, 1))
const before = await snapshot()`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('dump 全部卡片')
