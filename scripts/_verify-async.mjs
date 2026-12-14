import fs from 'node:fs'
const f = 'scripts/_verify-native-dnd.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const result = await page.evaluate(() => {`,
  `const result = await page.evaluate(async () => {
  const tick = (ms = 60) => new Promise(resolve => setTimeout(resolve, ms))`,
)
t = t.replace(
  `  from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }))`,
  `  from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }))
  await tick()`,
)
t = t.replace(
  `  to.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }))`,
  `  to.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }))
  await tick()`,
)
t = t.replace(
  `  from.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }))`,
  `  await tick()
  const afterDrop = order()
  from.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }))
  await tick(200)`
)
t = t.replace(`return { before, after: order(), fromId, payload }`, `return { before, afterDrop, after: order(), fromId, payload }`)
fs.writeFileSync(f, t, 'utf8')
console.log('测试改为分步 await')
