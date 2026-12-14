import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8')

// DragState 增加来源
t = t.replace(`interface DragState {
  id: string`, `interface DragState {
  /** Which gesture started this: the pointer path must not react to a native drag's pointercancel. */
  source: 'pointer' | 'html'
  id: string`)

// startAt 接收来源
t = t.replace(`  const startAt = useCallback((id: string, clientY: number): DragState | null => {`,
  `  const startAt = useCallback((id: string, clientY: number, source: 'pointer' | 'html'): DragState | null => {`)
t = t.replace(`    const state: DragState = { id, index, startY: clientY, step: height + gap, centres, slots: slotTops }`,
  `    const state: DragState = { source, id, index, startY: clientY, step: height + gap, centres, slots: slotTops }`)
t = t.replace(`    const state = startAt(id, event.clientY)
    if (state === null) return`, `    const state = startAt(id, event.clientY, 'pointer')
    if (state === null) return`)
t = t.replace(`    startAt(id, event.clientY)
  }, [startAt])`, `    startAt(id, event.clientY, 'html')
  }, [startAt])`)

// 指针 effect 只在指针手势里生效
t = t.replace(`  useEffect(() => {
    if (drag === null) return
    const onMove = (event: PointerEvent): void => {`,
  `  useEffect(() => {
    // A native drag also fires pointercancel; without this guard the restored pointer path ended
    // the HTML5 gesture on its first dragover.
    if (drag === null || drag.source !== 'pointer') return
    const onMove = (event: PointerEvent): void => {`)

// 移除临时诊断
t = t.replace(/\s*;\(globalThis as unknown as Record<string, unknown>\)\.__dnd2 = \{ id, index, list: list\.slice\(0, 6\) \}\n/, '\n')
fs.writeFileSync(f, t, 'utf8')
console.log('手势来源已区分，诊断移除')
