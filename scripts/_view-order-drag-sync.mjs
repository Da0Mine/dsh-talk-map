import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

// view-order: set()
{
  const f = 'src/client/view-order.ts'
  let t = read(f)
  if (!t.includes('  set(next: readonly string[]): void {')) {
    t = t.replace(`  /** Drop an id that no longer exists (session deleted). */`, `  /** Replace the list (a manual drag reorders the viewed block). */
  set(next: readonly string[]): void {
    load()
    const cleaned = [...new Set(next.filter(id => typeof id === 'string' && id !== ''))].slice(0, MAX_ENTRIES)
    if (cleaned.length === order.length && cleaned.every((id, index) => id === order[index])) return
    order = cleaned
    persist()
    emit()
  },
  /** Drop an id that no longer exists (session deleted). */`)
    write(f, t)
  }
}

// SidebarQueue: drag order must match the displayed (view-order-first) list
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = read(f)
  const before = `  const queueIds = rows.map(row => row.sessionId)`
  if (!t.includes(before)) throw new Error('queueIds line not found')
  t = t.replace(before, `  // The displayed order (viewed block first), not the raw bucket order: the drag geometry and
  // the committed sequence must be the list the user actually sees.
  const queueIds = rowsWithViewing.map(row => row.sessionId)`)
  const applyBefore = `  const queueDrag = useReorder(queueIds, next => { setQueueOrder(() => next) })`
  if (!t.includes(applyBefore)) throw new Error('queueDrag line not found')
  t = t.replace(applyBefore, `  const queueDrag = useReorder(queueIds, next => {
    setQueueOrder(() => next)
    // Dragging inside the viewed block reorders that block; dragging a viewed card below an
    // unviewed one drops it out of the block (so the drag is not silently undone).
    const viewed = new Set(viewedOrder)
    const prefix: string[] = []
    for (const id of next) {
      if (!viewed.has(id)) break
      prefix.push(id)
    }
    viewOrder.set(prefix)
  })`)
  write(f, t)
}

// StatusRail: same sync on drag commits
{
  const f = 'src/client/StatusRail.tsx'
  let t = read(f)
  const helper = `  const setOrder = sharedOrder.update`
  if (!t.includes(helper)) throw new Error('setOrder anchor not found')
  if (!t.includes('const commitDragOrder')) {
    t = t.replace(helper, `  /** A drag commit: shared order + the viewed block (so the drag is not undone by the view order). */
  const commitDragOrder = (next: readonly string[]): void => {
    writeSharedOrder(next)
    const viewed = new Set(viewOrder.get())
    const prefix: string[] = []
    for (const cardId of next) {
      const sessionId = sessionOfCard.get(cardId) ?? cardId
      if (!viewed.has(sessionId)) break
      prefix.push(sessionId)
    }
    viewOrder.set(prefix)
  }
  const setOrder = sharedOrder.update`)
  }
  t = t.replace(`  const recentDrag = useReorder(recentRenderedIds, next => { writeSharedOrder(next) })`, `  const recentDrag = useReorder(recentRenderedIds, next => { commitDragOrder(next) })`)
  // the pointer drag commit (setOrder block) - only that one writes inside setOrder callback
  const dragCommit = `          writeSharedOrder(next)
          return next`
  if (t.includes(dragCommit)) {
    t = t.replace(dragCommit, `          commitDragOrder(next)
          return next`)
  }
  write(f, t)
}
