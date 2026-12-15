import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')

// foldedSet 定义之后加「拖拽期间冻结折叠集合」
const setLine = t.match(/  const foldedSet = useMemo\(\(\) => new Set\(Object\.values\(foldedCards\)\.flat\(\)\), \[foldedCards\]\)/)
if (!setLine) throw new Error('foldedSet definition not found')

const addition = `  const foldedSet = useMemo(() => new Set(Object.values(foldedCards).flat()), [foldedCards])
  /**
   * Freeze which cards are folded while a frame or a card is being dragged. Members stream in
   * and out of the grid as the folder moves, and 0.8.70 no longer puts folded cards in the node
   * model — so re-evaluating folding per drag frame unmounted and remounted whole swathes of the
   * board (the flicker). The frozen set keeps the same cards mounted until the drop lands.
   */
  const frozenFoldRef = useRef<Set<string> | null>(null)
  const dragGesture = liveFrame !== null || draggingCardId !== null
  const effectiveFolded = dragGesture ? (frozenFoldRef.current ?? foldedSet) : foldedSet
  useEffect(() => {
    if (dragGesture) {
      if (frozenFoldRef.current === null) frozenFoldRef.current = foldedSet
    } else {
      frozenFoldRef.current = null
    }
  }, [dragGesture, foldedSet])`

t = t.replace(setLine[0], addition)

// liveNodes 里的卡片过滤器改用冻结集合
const filterLine = `      .filter(([cardId]) => !foldedSet.has(cardId))`
if (!t.includes(filterLine)) throw new Error('cardNodes filter not found')
t = t.replace(filterLine, `      .filter(([cardId]) => !effectiveFolded.has(cardId))`)

fs.writeFileSync(f, t, 'utf8')
console.log('拖拽期间冻结折叠集合已加入')
