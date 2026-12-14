import fs from 'node:fs'

// 1) 让被拖的卡在视觉上跟着指针走（原生 HTML5 只会给一个半透明 ghost，DOM 元素原地不动）
{
  const f = 'src/client/reorder.ts'
  let t = fs.readFileSync(f, 'utf8')

  if (!t.includes('setDragImage')) {
    t = t.replace(
      `    const dataTransfer = event.dataTransfer
    if (dataTransfer !== null) {
      try {`,
      `    const dataTransfer = event.dataTransfer
    if (dataTransfer !== null) {
      try {
        // Suppress the browser's own ghost image: the card itself follows the pointer below, and
        // two moving copies read as a glitch.
        const ghost = document.createElement('canvas')
        ghost.width = 1
        ghost.height = 1
        dataTransfer.setDragImage(ghost, 0, 0)
      } catch {
        // Refusing the ghost only costs the duplicate; the drag still works.
      }
      try {`,
    )
  }

  if (!t.includes('setOffsetY(event.clientY - dragRef.current.startY)')) {
    t = t.replace(
      `    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = 'move'
    const target = targetAt(event.clientY)`,
      `    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = 'move'
    // Follow the pointer: the dragged row is translated by this, exactly like the pointer path.
    const current = dragRef.current
    if (current !== null) setOffsetY(event.clientY - current.startY)
    const target = targetAt(event.clientY)`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('reorder: ghost 抑制 + 跟随指针')
}

// 2) 拖起时把被拖卡片设为 pointer-events:none，dragover 才能落到下面的兄弟卡上
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const marker = `...(queueDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)' } : {}),`
  if (t.includes(marker)) {
    t = t.replace(marker, `...(queueDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)', pointerEvents: 'none' as const } : {}),`)
  }
  const marker2 = `...(recentDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)' } : {}),`
  if (t.includes(marker2)) {
    t = t.replace(marker2, `...(recentDrag.draggingId === row.sessionId ? { zIndex: 3, boxShadow: '0 12px 30px rgba(0,0,0,0.45)', pointerEvents: 'none' as const } : {}),`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('卡片拖起时 pointer-events:none')
}
