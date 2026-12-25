import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `    dragEndAt.current = Date.now()
    setFlipPhase(0)
    dragRef.current = null`
if (!t.includes(before)) throw new Error('finish anchor not found')
t = t.replace(before, `    // Only a real reorder should swallow the click that follows. Marking every pointer-up as a
    // "drag end" made shouldIgnoreClick() true for 350ms after an ordinary click, so a clicked or
    // double-clicked card in the rail's 「最近的任务」 list never reached its handler.
    if (willReorder) dragEndAt.current = Date.now()
    setFlipPhase(0)
    dragRef.current = null`)
fs.writeFileSync(f, t, 'utf8')
console.log('reorder.finish guard fixed')
