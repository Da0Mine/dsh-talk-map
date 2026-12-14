import fs from 'node:fs'
const f = 'scripts/_real-dnd.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const out = { before: cards.map(c => c.id) }`,
  `await page.evaluate(() => {
  window.__drag = []
  for (const type of ['dragstart', 'dragover', 'drop', 'dragend', 'mousedown', 'mousemove']) {
    document.addEventListener(type, (event) => {
      const target = event.target
      const id = target instanceof Element ? (target.closest('[data-talkmap-queue]')?.getAttribute('data-talkmap-queue') ?? target.tagName) : 'doc'
      window.__drag.push(type + ':' + id)
    }, true)
  }
})
const out = { before: cards.map(c => c.id) }`,
)
t = t.replace(
  `out.stored = await page.evaluate(() => localStorage.getItem('dsh.talk-map.order.v1'))`,
  `out.stored = await page.evaluate(() => localStorage.getItem('dsh.talk-map.order.v1'))
  out.events = await page.evaluate(() => window.__drag.slice(0, 40))`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('已加事件轨迹')
