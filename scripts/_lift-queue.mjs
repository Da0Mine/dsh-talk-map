import fs from 'node:fs'

// 内侧：若正在看的会话在队列区（有灯/草稿），也临时提到队列第一位
{
  const f = 'src/client/StatusRail.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('orderedWithViewing')) {
    t = t.replace(
      `  const recentEntriesOrdered = useMemo(() => [...(props.recent ?? [])], [props.recent])`,
      `  // A viewed conversation that carries a lamp lives in the queue above; putting it first there
  // is the same "temporarily lift what I am looking at" rule applied to the other section.
  const orderedWithViewing = useMemo(() => {
    const viewing = props.currentSessionId
    if (viewing === undefined) return ordered
    const index = ordered.findIndex(entry => entry.sessionId === viewing)
    if (index <= 0) return ordered
    return [ordered[index]!, ...ordered.slice(0, index), ...ordered.slice(index + 1)]
  }, [ordered, props.currentSessionId])

  const recentEntriesOrdered = useMemo(() => [...(props.recent ?? [])], [props.recent])`,
    )
    t = t.replace(`          {ordered.map((entry, index) => {`, `          {orderedWithViewing.map((entry, index) => {`)
    t = t.replace(
      `      return sortQueueRows(props.entries.map(entry => ({`,
      `      return sortQueueRows(props.entries.map(entry => ({`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('StatusRail: 队列区也临时置顶')
  }
}

// 外侧：rect 用 activeSession 已有的，直接对 rows 做同样的提升
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('rowsWithViewing')) {
    t = t.replace(
      `  const recentRows = useMemo(() => {`,
      `  /** The viewed conversation floats to the front of whichever section it belongs to. */
  const rowsWithViewing = useMemo(() => {
    if (activeSession === undefined) return rows
    const index = rows.findIndex(row => row.sessionId === activeSession)
    if (index <= 0) return rows
    return [rows[index]!, ...rows.slice(0, index), ...rows.slice(index + 1)]
  }, [rows, activeSession])

  const recentRows = useMemo(() => {`,
    )
    t = t.replace(`        {rows.map((row) => {`, `        {rowsWithViewing.map((row) => {`)
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 队列区也临时置顶')
  }
}
