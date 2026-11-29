import fs from 'node:fs'

// MapCanvas：最近区传 manualOrder（sessionId 语汇 = sharedOrder 原文）
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("from './shared-order.ts'")) {
    t = t.replace(/^import /m, `import { sharedOrder } from './shared-order.ts'\nimport `)
  }
  if (!t.includes('manualOrder:')) {
    t = t.replace(
      `    limit: MAX_RECENT_TASKS,
    promoted: promotedRecent,`,
      `    limit: MAX_RECENT_TASKS,
    promoted: promotedRecent,
    manualOrder: [...sharedOrder.get()],`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('MapCanvas: manualOrder')
  }
}

// SidebarQueue：同样
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('manualOrder:')) {
    t = t.replace(
      `      limit: MAX_RECENT_TASKS,`,
      `      limit: MAX_RECENT_TASKS,
      manualOrder: [...queueOrder],`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: manualOrder')
  }
}
