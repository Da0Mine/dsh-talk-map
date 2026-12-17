import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `    // Follow the pointer: the dragged row is translated by this, exactly like the pointer path.
    const current = dragRef.current
    if (current !== null) setOffsetY(event.clientY - current.startY)
`
if (!t.includes(before)) throw new Error('follow block not found')
t = t.replace(before, `    // 0.8.101: follow-pointer removed again. 0.8.88 (confirmed working by the user) had neither
    // setDragImage nor this translation; both landed in 0.8.89, the first build where dragging
    // stopped starting. With this gone the HTML5 path is byte-for-byte the 0.8.88 behaviour.
`)
fs.writeFileSync(f, t, 'utf8')
console.log('follow removed')
