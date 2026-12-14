import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8')

// 1) 恢复 offsetY 状态与 begin（指针模式），地图内侧栏 StatusRail 仍在用
if (!t.includes('const [offsetY')) {
  t = t.replace(
    `  const [flipPhase, setFlipPhase] = useState<0 | 1 | 2>(2)`,
    `  const [offsetY, setOffsetY] = useState(0)
  const [flipPhase, setFlipPhase] = useState<0 | 1 | 2>(2)`,
  )
}

if (!t.includes('  const begin = useCallback(')) {
  t = t.replace(
    `  const beginHtml = useCallback((event: React.DragEvent<HTMLElement>, id: string) => {`,
    `  /** Pointer mode, still used by the map's own rail (it has no external drag target). */
  const begin = useCallback((event: React.PointerEvent<HTMLElement>, id: string) => {
    if (event.button !== 0) return
    if ((event.target as HTMLElement).closest('button') !== null) return
    const state = startAt(id, event.clientY)
    if (state === null) return
    setOffsetY(0)
    event.preventDefault()
  }, [startAt])

  const beginHtml = useCallback((event: React.DragEvent<HTMLElement>, id: string) => {`,
  )
}

// 2) 指针模式的移动/释放 effect
if (!t.includes("window.addEventListener('pointermove', onMove)")) {
  t = t.replace(
    `  return {
    draggingId: drag?.id,`,
    `  useEffect(() => {
    if (drag === null) return
    const onMove = (event: PointerEvent): void => {
      setOffsetY(event.clientY - drag.startY)
      const target = targetAt(event.clientY)
      if (target >= 0) setHover(target)
    }
    const onUp = (): void => { finish(hoverRef.current) }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [drag, finish, targetAt])

  return {
    draggingId: drag?.id,`,
  )
}

// 3) API 暴露 offsetY(drag 位移) 与 begin
t = t.replace(`    offsetY: 0,`, `    offsetY,`)
t = t.replace(
  `    beginHtml,
    overHtml,`,
  `    begin,
    beginHtml,
    overHtml,`,
)
t = t.replace(
  `  beginHtml: (event: React.DragEvent<HTMLElement>, id: string) => void`,
  `  /** Pointer mode (map rail): press anywhere on the row to reorder it. */
  begin: (event: React.PointerEvent<HTMLElement>, id: string) => void
  beginHtml: (event: React.DragEvent<HTMLElement>, id: string) => void`,
)

// finish 里清 offsetY
t = t.replace(`    dragRef.current = null
    setDrag(null)
    setHover(-1)`, `    dragRef.current = null
    setDrag(null)
    setHover(-1)
    setOffsetY(0)`)
fs.writeFileSync(f, t, 'utf8')
console.log('指针模式 begin/offsetY 已恢复')
