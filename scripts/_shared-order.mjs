import fs from 'node:fs'

// ---------- StatusRail：改用共享顺序 ----------
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("from './shared-order.ts'")) {
    t = t.replace(/^import /m, `import { sharedOrder } from './shared-order.ts'\nimport `)
  }
  // 本地 order 状态 → 共享快照
  t = t.replace(
    `  const [order, setOrder] = useState<string[]>(() => readOrder())`,
    `  const order = useSyncExternalStore(sharedOrder.subscribe, sharedOrder.get) as string[]
  const setOrder = sharedOrder.update`,
  )
  t = t.replace(/writeOrder\(next\)/g, 'sharedOrder.set(next)')
  // 未用的读写函数删掉（保留常量无碍，但避免死代码被调用）
  fs.writeFileSync(f, t, 'utf8')
  console.log('StatusRail: 共享顺序')
}

// ---------- SidebarQueue：改用共享顺序 ----------
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("from './shared-order.ts'")) {
    t = t.replace(/^import /m, `import { sharedOrder } from './shared-order.ts'\nimport `)
  }
  t = t.replace(
    `  const [queueOrder, setQueueOrder] = useState<string[]>([])`,
    `  // Same persisted order the map rail uses, so both surfaces list the same sequence.
  const queueOrder = useSyncExternalStore(sharedOrder.subscribe, sharedOrder.get) as string[]
  const setQueueOrder = sharedOrder.update`,
  )
  // 去掉本地同步 effect（原先在本地维护一份）
  const syncStart = t.indexOf('  const queueIds = rows.map(row => row.sessionId)')
  const syncEnd = t.indexOf('  }, [queueIds.join', syncStart)
  if (syncStart >= 0 && syncEnd >= 0) {
    const close = t.indexOf(')', syncEnd)
    t = t.slice(0, syncStart) + `  const queueIds = rows.map(row => row.sessionId)\n` + t.slice(close + 1)
    console.log('SidebarQueue: 移除本地同步 effect')
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 共享顺序')
}
