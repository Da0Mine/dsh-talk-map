import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')

const old = `    afterMark = await readChip(unreadPoint.sessionId)
    await page.mouse.click(unreadPoint.x, unreadPoint.y, { button: 'right' })`

const fresh = `    afterMark = await readChip(unreadPoint.sessionId)
    // 标记后卡片可能因重新排版移动过：第二次右键前重新取坐标，否则会点到空白处。
    const again = await page.evaluate((sessionId) => {
      const state = window.__harness.state()
      const node = [...document.querySelectorAll('.react-flow__node')]
        .find(el => state.cards[el.getAttribute('data-id')]?.sessionId === sessionId)
      if (node === undefined) return null
      const r = node.getBoundingClientRect()
      return { x: r.x + 40, y: r.y + 12 }
    }, unreadPoint.sessionId)
    await page.mouse.click(again.x, again.y, { button: 'right' })`

if (!t.includes(old)) throw new Error('probe second click anchor missing')
t = t.replace(old, fresh)
fs.writeFileSync(f, t, 'utf8')
console.log('probe: 第二次右键重新取坐标')
