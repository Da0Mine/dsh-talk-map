import fs from 'node:fs'
const f = 'src/client/recent-tasks.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `  const promotedAll = [
    ...(input.promotedList ?? []),
    ...(input.promoted === undefined ? [] : [input.promoted]),
  ]`
if (!t.includes(before)) throw new Error('promotedAll block not found')
t = t.replace(before, `  // The conversation being viewed right now goes first; the rest of the viewed stack follows
  // (most recently viewed next). Previously promotedList came first and the active one last,
  // so the card you were looking at sat behind the previously viewed ones.
  const promotedAll = [
    ...(input.promoted === undefined ? [] : [input.promoted]),
    ...(input.promotedList ?? []),
  ]`)
fs.writeFileSync(f, t, 'utf8')
console.log('promoted order fixed')
