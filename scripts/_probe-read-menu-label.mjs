import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const old = `    secondMenu = await page.evaluate(() =>
      [...document.querySelectorAll('[role="menuitem"]')].map(node => node.textContent.trim()))
    await clickMenuItem('标为未读')
    await page.waitForTimeout(600)
    afterRead = await readChip(unreadPoint.sessionId)
  }`
if (!t.includes(old)) throw new Error('probe unread section not found')
t = t.replace(old, `    secondMenu = await page.evaluate(() =>
      [...document.querySelectorAll('[role="menuitem"]')].map(node => node.textContent.trim()))
    // After the card is marked unread the same item offers the opposite direction.
    await clickMenuItem('标为已读')
    await page.waitForTimeout(600)
    afterRead = await readChip(unreadPoint.sessionId)
  }`)
const anchor = `  check('再次右键「标为未读」→ 标记被清除（存储层）',
    stillMarked === false,
    \`finished 仍含该会话: \${stillMarked} menu=\${JSON.stringify(secondMenu ?? null)}\`)`
if (!t.includes(anchor)) throw new Error('probe check anchor not found')
t = t.replace(anchor, `  check('标记为未读后，菜单项变成「标为已读」',
    (secondMenu ?? []).some(text => text.includes('标为已读')),
    JSON.stringify(secondMenu ?? null))
  check('再次右键「标为已读」→ 标记被清除（存储层）',
    stillMarked === false,
    \`finished 仍含该会话: \${stillMarked} menu=\${JSON.stringify(secondMenu ?? null)}\`)`)
fs.writeFileSync(f, t, 'utf8')
console.log('probe updated')
