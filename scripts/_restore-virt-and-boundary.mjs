import fs from 'node:fs'

// 1) 恢复虚拟化：去掉它之后 100+ 节点每帧全量渲染 → 用户那边从「闪」恶化成「整窗黑闪」
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `        // Virtualisation removed 2026-12-14: with onlyRenderVisibleElements on (boards over 30
        // cards), dragging a workspace frame made React Flow re-evaluate visibility every frame and
        // unmount/remount whole swathes of the board — the map visibly flashed. It never showed a
        // measurable speed-up when it was introduced either, so render the board plainly.`
    if (!t.includes(before)) throw new Error('virtualisation comment not found')
  t = t.replace(
    before,
    `        // Restored 2026-12-15: without it a 100+ card board re-rendered EVERY node on every drag
        // frame, and the user's window went from flickering to flashing black whole-screen. The
        // earlier flicker is handled by freezing the folded set while a drag is in flight.`,
  )
  const anchor = `        // Restored 2026-12-15: without it a 100+ card board re-rendered EVERY node on every drag`
  const idx = t.indexOf(anchor)
  // 找到 nodes={nodes} 行，前一行插入 prop
  const nodesLine = `        nodes={nodes}`
  if (!t.includes(nodesLine)) throw new Error('nodes prop not found')
  t = t.replace(nodesLine, `        onlyRenderVisibleElements={Object.keys(visibleCards).length > 30}\n${nodesLine}`)
  fs.writeFileSync(f, t, 'utf8')
  console.log('虚拟化已恢复（>30 卡）')
}

// 2) 地图面板包错误边界：MapCanvas 渲染抛错时不让整个窗口黑掉
{
  const f = 'src/client/MapOverlay.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('<ErrorBoundary')) {
    t = t.replace(`<MapCanvas {...props} />`, `<ErrorBoundary label="map"><MapCanvas {...props} /></ErrorBoundary>`)
    t = t.replace(`import { GlobalSearch } from './GlobalSearch.tsx'`, `import { ErrorBoundary } from './ErrorBoundary.tsx'\nimport { GlobalSearch } from './GlobalSearch.tsx'`)
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('MapCanvas 包进 ErrorBoundary')
}
