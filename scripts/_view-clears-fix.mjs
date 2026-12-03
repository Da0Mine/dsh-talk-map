import fs from 'node:fs'
const f = 'scripts/_view-clears-mark.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const again = await cardPoint()
const afterClick = await (async () => {
  if (again === null) return { error: 'card vanished after marking' }
  await page.mouse.click(again.x, again.y)
  await page.waitForTimeout(1200)
  return { marked: await marked() }
})()`,
  `// 用元素 click 触发 React 处理函数（坐标点击可能落到子元素或被重排挪走）
const clicked = await page.evaluate(() => {
  const card = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
    .find(n => ['Error', 'Done', 'Waiting', 'Running'].some(k => n.className.includes('tm_cardLamp' + k)) || true)
  if (card === undefined) return false
  card.click()
  return true
})
await page.waitForTimeout(1500)
const afterClick = { clicked, marked: await marked() }`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('改为元素 click')
