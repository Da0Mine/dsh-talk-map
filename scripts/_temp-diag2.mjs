import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`    const list = idsRef.current
    const index = list.indexOf(id)
    if (index < 0) return null`, `    const list = idsRef.current
    const index = list.indexOf(id)
    ;(globalThis as unknown as Record<string, unknown>).__dnd2 = { id, index, list: list.slice(0, 6) }
    if (index < 0) return null`)
fs.writeFileSync(f, t, 'utf8')
console.log('临时诊断：startAt 的 id/index')
