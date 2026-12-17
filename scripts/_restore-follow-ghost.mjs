import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

// 1) 恢复「被拖卡片跟随指针」
const followAnchor = `    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = 'move'
`
if (!t.includes('setOffsetY(event.clientY - current.startY)')) {
  if (!t.includes(followAnchor)) throw new Error('overHtml anchor missing')
  t = t.replace(followAnchor, followAnchor + `    // Follow the pointer: the dragged row is translated by this, exactly like the pointer path.
    const current = dragRef.current
    if (current !== null) setOffsetY(event.clientY - current.startY)
`)
  console.log('follow restored')
}

// 2) 恢复隐藏浏览器自带 ghost 的 setDragImage（用挂到 body 的 1×1 透明 Image，下一拍移除）
const payloadAnchor = `      try {
        // Same payload the host's own rows set: the Session id, under the Session drag type.`
if (!t.includes('setDragImage')) {
  if (!t.includes(payloadAnchor)) throw new Error('payload anchor missing')
  t = t.replace(payloadAnchor, `      try {
        // Hide the browser's own ghost: the card itself follows the pointer, and two moving
        // copies read as a glitch. A 1x1 transparent IMAGE attached to the document (a detached
        // canvas can make Chromium drop the drag entirely).
        const ghost = new Image()
        ghost.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
        ghost.style.position = 'fixed'
        ghost.style.top = '-10px'
        ghost.style.left = '-10px'
        ghost.width = 1
        ghost.height = 1
        document.body.appendChild(ghost)
        dataTransfer.setDragImage(ghost, 0, 0)
        window.setTimeout(() => { ghost.remove() }, 0)
      } catch {
        // Refusing the ghost only costs the duplicate; the drag still works.
      }
      try {
        // Same payload the host's own rows set: the Session id, under the Session drag type.`)
  console.log('setDragImage restored')
}
fs.writeFileSync(f, t, 'utf8')
