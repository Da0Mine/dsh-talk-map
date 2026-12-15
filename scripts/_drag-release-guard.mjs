import fs from 'node:fs'

// 1) StatusRail：pointerup 丢失时（在窗口外松手、或拖动画布时被别的捕获）不再把 drag 卡住
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `    const onMove = (event: PointerEvent): void => {
      const startY = dragRef.current?.startPointerY`
  if (!t.includes(before)) throw new Error('StatusRail onMove anchor missing')
  if (!t.includes('buttons === 0')) {
    t = t.replace(before, `    const onMove = (event: PointerEvent): void => {
      // The release can happen where our pointerup never arrives (another pointer capture, or the
      // window lost the event). With no button down the gesture is over: drop it, otherwise the
      // picked slot stays hidden (the "card vanished, empty slot remains" symptom).
      if (event.buttons === 0) { onUp(); return }
      const startY = dragRef.current?.startPointerY`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail 加了丢 pointerup 的兜底')
}

// 2) reorder.ts 指针模式同样兜底
{
  const f = 'src/client/reorder.ts'
  let t = fs.readFileSync(f, 'utf8')
  const before = `    const onMove = (event: PointerEvent): void => {
      setOffsetY(event.clientY - drag.startY)`
  if (!t.includes(before)) throw new Error('reorder onMove anchor missing')
  if (!t.includes('event.buttons === 0')) {
    t = t.replace(before, `    const onMove = (event: PointerEvent): void => {
      if (event.buttons === 0) { finish(hoverRef.current); return }
      setOffsetY(event.clientY - drag.startY)`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('reorder 指针模式也加了兜底')
}
