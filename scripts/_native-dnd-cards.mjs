import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')

// 1) 队列卡片：原生 HTML5 拖拽（排序 + 拖出，一个手势）
const queueBefore = `              onPointerDown={event => { queueDrag.begin(event, row.sessionId) }}`
const queueAfter = `              draggable
              onDragStart={event => { queueDrag.beginHtml(event, row.sessionId) }}
              onDragOver={queueDrag.overHtml}
              onDrop={queueDrag.dropHtml}
              onDragEnd={queueDrag.endHtml}`
const queueCount = t.split(queueBefore).length - 1

// 2) 「最近的任务」卡片：同样处理
const recentBefore = `onPointerDown={event => { recentDrag.begin(event, row.sessionId) }}`
const recentCount = t.split(recentBefore).length - 1

if (queueCount === 0 && recentCount === 0) throw new Error('no pointer reorder wiring found')

if (queueCount > 0) t = t.split(queueBefore).join(queueAfter)
if (recentCount > 0) {
  t = t.split(recentBefore).join(`draggable
            onDragStart={event => { recentDrag.beginHtml(event, row.sessionId) }}
            onDragOver={recentDrag.overHtml}
            onDrop={recentDrag.dropHtml}
            onDragEnd={recentDrag.endHtml}`)
}

// 3) 整卡都能拖出了，标题上那份就不再需要（避免嵌套拖源）
t = t.replace(/\s*\{\.\.\.dragOut\(row\.sessionId\)\}/g, '')

// 4) dragOut 只保留 i18n 提示：挂到整卡的 title 上
if (t.includes('function dragOut(')) {
  t = t.replace(
    /\/\*\*\n \* The host's own session drag payload[\s\S]*?\n}\n\n/,
    '',
  )
  t = t.replace(`const SESSION_DRAG_TYPE = 'application/x-dsh-session'\n\n`, '')
}
fs.writeFileSync(f, t, 'utf8')
console.log('队列卡片改为原生拖拽；替换 queue=' + queueCount + ', recent=' + recentCount)
