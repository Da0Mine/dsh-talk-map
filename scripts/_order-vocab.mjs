import fs from 'node:fs'
const f = 'src/client/StatusRail.tsx'
let t = fs.readFileSync(f, 'utf8')

// 共享顺序统一用 sessionId（外侧栏一直是 sessionId），内侧读写时做映射
t = t.replace(
  `  const order = useSyncExternalStore(sharedOrder.subscribe, sharedOrder.get) as string[]`,
  `  /** Shared order stores SESSION ids (the sidebar queue always did); the rail drags by card id. */
  const sharedOrderIds = useSyncExternalStore(sharedOrder.subscribe, sharedOrder.get) as string[]
  const order = useMemo(() => {
    const bySession = new Map(props.entries.map(entry => [entry.sessionId, entry.cardId]))
    const cards: string[] = []
    for (const sessionId of sharedOrderIds) {
      const cardId = bySession.get(sessionId)
      if (cardId !== undefined) cards.push(cardId)
    }
    return cards
  }, [sharedOrderIds, props.entries])
  const sessionOfCard = useMemo(
    () => new Map(props.entries.map(entry => [entry.cardId, entry.sessionId])),
    [props.entries],
  )
  /** Writes are converted back to session ids so both surfaces share one vocabulary. */
  const writeSharedOrder = (next: readonly string[]): void => {
    sharedOrder.set(next.map(cardId => sessionOfCard.get(cardId) ?? cardId))
  }`,
)
t = t.replaceAll('sharedOrder.set(next)', 'writeSharedOrder(next)')
fs.writeFileSync(f, t, 'utf8')
console.log('StatusRail: 顺序改用 sessionId 语汇')
