import fs from 'node:fs'

// 1) 不要再把拖拽源设成 pointer-events:none —— Chromium 会因此中断整个拖拽手势
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(", pointerEvents: 'none' as const } : {}),", ' } : {}),')
  fs.writeFileSync(f, t, 'utf8')
  console.log('已移除拖拽源的 pointer-events:none')
}

// 2) ghost 抑制改用 1×1 透明 Image（挂在 body 上），比游离 canvas 更稳
{
  const f = 'src/client/reorder.ts'
  let t = fs.readFileSync(f, 'utf8')
  const before = `        // Suppress the browser's own ghost image: the card itself follows the pointer below, and
        // two moving copies read as a glitch.
        const ghost = document.createElement('canvas')
        ghost.width = 1
        ghost.height = 1
        dataTransfer.setDragImage(ghost, 0, 0)`
    if (!t.includes(before)) throw new Error('ghost block missing')
  t = t.replace(
    before,
    `        // Suppress the browser's own ghost image: the card itself follows the pointer below, and
        // two moving copies read as a glitch. A 1x1 transparent IMAGE that is attached to the
        // document (a detached canvas can make Chromium drop the drag entirely).
        const ghost = new Image()
        ghost.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
        ghost.style.position = 'fixed'
        ghost.style.top = '-10px'
        ghost.style.left = '-10px'
        ghost.width = 1
        ghost.height = 1
        document.body.appendChild(ghost)
        dataTransfer.setDragImage(ghost, 0, 0)
        window.setTimeout(() => { ghost.remove() }, 0)`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('ghost 改为 1×1 透明 Image')
}
