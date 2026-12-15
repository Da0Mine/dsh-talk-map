import fs from 'node:fs'
const f = 'scripts/_flicker-frame-drag.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`const out = { handle }`, `const out = { handle }
const track = () => page.evaluate(() => {
  const frame = document.querySelector('.react-flow__node[data-id="frame-ws-daily"]')
  const cards = [...document.querySelectorAll('.react-flow__node')].map(n => n.getAttribute('data-id'))
  return { frame: frame === null ? null : (() => { const r = frame.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y) } })(), nodes: cards.length, cards }
})
out.beforeDrag = await track()`)
t = t.replace(`  out.counts = await page.evaluate(() => {`, `  out.afterDrag = await track()
  out.counts = await page.evaluate(() => {`)
t = t.replace(
  `    return { id: frame.getAttribute('data-id'), x: r.x + Math.min(40, r.width / 2), y: r.y + Math.min(14, r.height / 2), w: r.width }`,
  `    const card = frame.querySelector('[data-talkmap-session]')
    const label = frame.querySelector('div,span')
    const lr = (label ?? frame).getBoundingClientRect()
    return { id: frame.getAttribute('data-id'), x: lr.x + Math.min(30, lr.width / 2), y: lr.y + Math.min(10, lr.height / 2), w: r.width, labelText: (label?.textContent ?? '').slice(0, 20) }`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('测试加前后位置与 label')
