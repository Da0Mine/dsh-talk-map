import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8')

// 1) 去掉渲染期的 dragRef 覆盖（正是它把 startAt 写入的状态清成 null）
t = t.replace(`  const dragRef = useRef<DragState | null>(null)
  dragRef.current = drag
`, `  // Written ONLY by startAt / finish / endHtml. A render-time \`dragRef.current = drag\` used to
  // overwrite it with the stale null state between dragstart and the first dragover, which is why
  // the native drag looked dead.
  const dragRef = useRef<DragState | null>(null)
`)

// 2) 移除临时诊断
t = t.replace(/\s*;\(globalThis as unknown as Record<string, unknown>\)\.__dndLog = \[.*?\]\.flat\(\)\n/g, '\n')
fs.writeFileSync(f, t, 'utf8')
console.log('dragRef 不再被渲染覆盖；诊断已移除')
