import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')

// 1) measuredRef + measuredOf 放在 liveNodes 前
const memoAnchor = `  const liveNodes = useMemo<TalkMapNode[]>(() => {`
if (!t.includes(memoAnchor)) throw new Error('liveNodes anchor missing')
if (!t.includes('const measuredRef = useRef')) {
  t = t.replace(
    memoAnchor,
    `  /**
   * React Flow measures every node once (ResizeObserver) and stores the size on the node's
   * \`measured\`. We rebuild the node array on every state tick (preview poll, status poll …); without
   * carrying \`measured\` over, a node briefly has no size, so \`onlyRenderVisibleElements\` decides
   * it is outside the viewport, unmounts it, and it never gets measured again — the board blinked
   * every few hundred milliseconds. Remember the measurements and put them back on every rebuild.
   */
  const measuredRef = useRef<Record<string, { width: number; height: number }>>({})
  const measuredOf = (id: string): { measured?: { width: number; height: number } } => {
    const size = measuredRef.current[id]
    return size === undefined ? {} : { measured: size }
  }

  const liveNodes = useMemo<TalkMapNode[]>(() => {`,
  )
}

// 2) 三处节点对象补 measured
const sites = [
  [`        id: \`frame-\${groupId}\`,
        type: 'wsFrame' as const,`, `        id: \`frame-\${groupId}\`,
        ...measuredOf(\`frame-\${groupId}\`),
        type: 'wsFrame' as const,`],
  [`        return {
          id: cardId,
          type: 'sessionCard' as const,`, `        return {
          id: cardId,
          ...measuredOf(cardId),
          type: 'sessionCard' as const,`],
  [`        id: \`stack-\${groupId}\`,
        type: 'stackCell' as const,`, `        id: \`stack-\${groupId}\`,
        ...measuredOf(\`stack-\${groupId}\`),
        type: 'stackCell' as const,`],
]
for (const [before, after] of sites) {
  if (!t.includes(before)) throw new Error('node site missing: ' + before.slice(0, 40))
  t = t.replace(before, after)
}

// 3) onNodesChange 记录 dimensions
const changeAnchor = `  const onNodesChange = (changes: NodeChange<TalkMapNode>[]): void => {`
if (!t.includes(changeAnchor)) throw new Error('onNodesChange anchor missing')
if (!t.includes('change.type === \'dimensions\'')) {
  t = t.replace(
    changeAnchor,
    `  const onNodesChange = (changes: NodeChange<TalkMapNode>[]): void => {
    for (const change of changes) {
      if (change.type === 'dimensions' && change.dimensions !== undefined) {
        measuredRef.current[change.id] = { width: change.dimensions.width, height: change.dimensions.height }
      } else if (change.type === 'remove') {
        delete measuredRef.current[change.id]
      }
    }`,
  )
}
fs.writeFileSync(f, t, 'utf8')
console.log('measured 尺寸保留已加')
