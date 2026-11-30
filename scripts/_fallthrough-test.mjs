import fs from 'node:fs'
const f = 'scripts/_mark-recent-check.mjs'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('fallThrough')) {
  t = t.replace(
    `  await page.waitForTimeout(900)
  after = await panel()`,
    `  // 复现真实时序：菜单在 pointerdown 关闭 → 同一手势的 click 落到卡片上
  await page.evaluate((sessionId) => {
    const card = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')].find(n => (n.textContent ?? '').includes(sessionId))
    card?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  }, 'x')
  const fallThrough = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
    cards[0]?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    return true
  })
  await page.waitForTimeout(900)
  after = await panel()`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('测试加 fall-through 模拟')
}
