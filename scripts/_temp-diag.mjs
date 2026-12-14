import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`  const beginHtml = useCallback((event: React.DragEvent<HTMLElement>, id: string) => {
    const dataTransfer = event.dataTransfer`, `  const beginHtml = useCallback((event: React.DragEvent<HTMLElement>, id: string) => {
    ;(globalThis as unknown as Record<string, unknown>).__dndLog = [((globalThis as unknown as { __dndLog?: string[] }).__dndLog ?? []), 'start:' + id].flat()
    const dataTransfer = event.dataTransfer`)
t = t.replace(`  const overHtml = useCallback((event: React.DragEvent<HTMLElement>) => {
    if (dragRef.current === null) return`, `  const overHtml = useCallback((event: React.DragEvent<HTMLElement>) => {
    ;(globalThis as unknown as Record<string, unknown>).__dndLog = [((globalThis as unknown as { __dndLog?: string[] }).__dndLog ?? []), 'over:' + (dragRef.current === null ? 'nostate' : 'state')].flat()
    if (dragRef.current === null) return`)
fs.writeFileSync(f, t, 'utf8')
console.log('临时诊断已插入')
