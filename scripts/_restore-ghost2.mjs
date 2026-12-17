import fs from 'node:fs'
const f = 'src/client/reorder.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

// 去掉 0.8.100 那段过时注释
const staleStart = t.indexOf('      // 0.8.100: NO setDragImage.')
const staleEnd = t.indexOf("      try {\n        // Same payload the host's own rows set")
if (staleStart >= 0 && staleEnd > staleStart) {
  t = t.slice(0, staleStart) + t.slice(staleEnd)
  console.log('stale comment removed')
}

// 插入隐藏 ghost 的 setDragImage 块
if (!t.includes('dataTransfer.setDragImage(ghost')) {
  const anchor = `      try {
        // Same payload the host's own rows set: the Session id, under the Session drag type.`
  if (!t.includes(anchor)) throw new Error('payload anchor missing')
  t = t.replace(anchor, `      try {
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
` + anchor)
  console.log('setDragImage block inserted')
}
fs.writeFileSync(f, t, 'utf8')
