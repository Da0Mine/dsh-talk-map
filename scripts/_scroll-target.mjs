import fs from 'node:fs'
const f = 'scripts/_mark-recent-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  const target = [...cards].reverse().find(n => !['Waiting', 'Running', 'Error', 'Done'].some(k => n.className.includes('tm_cardLamp' + k)))
  if (target === undefined) return null
  const r = target.getBoundingClientRect()`,
  `  const target = [...cards].reverse().find(n => !['Waiting', 'Running', 'Error', 'Done'].some(k => n.className.includes('tm_cardLamp' + k)))
  if (target === undefined) return null
  target.scrollIntoView({ block: 'center' })
  const r = target.getBoundingClientRect()`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('先滚动到可见')
