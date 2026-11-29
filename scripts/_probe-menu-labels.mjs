import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `    await page.mouse.click(unreadPoint.x, unreadPoint.y, { button: 'right' })
    await page.waitForTimeout(350)
    await clickMenuItem('标为已读')
    await page.waitForTimeout(600)
    afterRead = await readChip(unreadPoint.sessionId)`,
  `    await page.mouse.click(unreadPoint.x, unreadPoint.y, { button: 'right' })
    await page.waitForTimeout(350)
    const secondMenu = await page.evaluate(() =>
      [...document.querySelectorAll('[role="menuitem"]')].map(node => node.textContent.trim()))
    await clickMenuItem('标为已读')
    await page.waitForTimeout(600)
    afterRead = await readChip(unreadPoint.sessionId)
    ws?.write?.(JSON.stringify({ secondMenu }))`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('probe: 记录第二次菜单项')
