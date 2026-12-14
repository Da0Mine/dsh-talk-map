import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')
const before = `  const queueDrag = useReorder(queueIds, setQueueOrder)`
if (!t.includes(before)) throw new Error('queueDrag anchor missing')
t = t.replace(before, `  // sharedOrder.update takes an updater, not a sequence: passing the array straight through
  // threw "work is not a function" inside the drop handler (the reorder silently did nothing).
  const queueDrag = useReorder(queueIds, next => { setQueueOrder(() => next) })`)
fs.writeFileSync(f, t, 'utf8')
console.log('queue 的 apply 改成更新器')
