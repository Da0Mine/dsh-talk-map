import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8')
const before = `    const state: DragState = { id, index, startY: clientY, step: height + gap, centres, slots: slotTops }
    committed.current = false
    setDrag(state)
    setHover(index)
    return state`
if (!t.includes(before)) throw new Error('startAt tail missing')
t = t.replace(before, `    const state: DragState = { id, index, startY: clientY, step: height + gap, centres, slots: slotTops }
    committed.current = false
    // Write the ref NOW: a drop can arrive in the same tick as the dragstart (synthetic events do,
    // and a fast real gesture can too), and the handlers read the ref.
    dragRef.current = state
    setDrag(state)
    setHover(index)
    return state`)
// finish() 结束时把 ref 清空，避免下一次手势读到旧状态
t = t.replace(`    dragEndAt.current = Date.now()
    setFlipPhase(0)
    setDrag(null)
    setHover(-1)`, `    dragEndAt.current = Date.now()
    setFlipPhase(0)
    dragRef.current = null
    setDrag(null)
    setHover(-1)`)
fs.writeFileSync(f, t, 'utf8')
console.log('dragRef 改为同步写入')
