import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  const order = useMemo(() => {
    const bySession = new Map(props.entries.map(entry => [entry.sessionId, entry.cardId]))`,
  `  /** Both sections share the order, so the maps must cover queue AND recent entries. */
  const allEntries = useMemo(() => [...props.entries, ...(props.recent ?? [])], [props.entries, props.recent])
  const order = useMemo(() => {
    const bySession = new Map(allEntries.map(entry => [entry.sessionId, entry.cardId]))`,
)
t = t.replace(`  }, [sharedOrderIds, props.entries])`, `  }, [sharedOrderIds, allEntries])`)
t = t.replace(
  `  const sessionOfCard = useMemo(
    () => new Map(props.entries.map(entry => [entry.cardId, entry.sessionId])),
    [props.entries],
  )`,
  `  const sessionOfCard = useMemo(
    () => new Map(allEntries.map(entry => [entry.cardId, entry.sessionId])),
    [allEntries],
  )`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('StatusRail: 顺序映射覆盖最近区')
