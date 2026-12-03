import fs from 'node:fs'
const f = 'scripts/_view-clears-mark.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const clicked = await page.evaluate(() => {
  const card = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
    .find(n => ['Error', 'Done', 'Waiting', 'Running'].some(k => n.className.includes('tm_cardLamp' + k)) || true)
  if (card === undefined) return false
  card.click()
  return true
})`,
  `const clicked = await page.evaluate(() => {
  // 精确点"那张被标记的会话"，不要点第一张（之前点错人，误判）
  const card = document.querySelector('[data-talkmap-queue="s5"], [data-talkmap-queue-recent="s5"]')
  if (card === null) return false
  card.click()
  return true
})`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('改为精确点击 s5')
