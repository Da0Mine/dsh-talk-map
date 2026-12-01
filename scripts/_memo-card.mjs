import fs from 'node:fs'

// nodeTypes 里的卡片组件用 memo 包一层：开图时 100 张卡只要有一处状态变化就是 100 次重渲染，
// memo 让 props 未变的节点直接跳过（React Flow v12 不自带节点级 memo）。
{
  const f = 'src/client/MapCanvas.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('const MemoSessionCard')) {
    t = t.replace(
      `  sessionCard: SessionCardNode,`,
      `  // Memoised per node: with a 100-card board every preview/lamp update re-rendered all of them.
  sessionCard: MemoSessionCard,`,
    )
    t = t.replace(
      `const GRID = 16`,
      `const MemoSessionCard = memo(SessionCardNode)\n\nconst GRID = 16`,
    )
    if (!/import \{[^}]*\bmemo\b/.test(t)) {
      t = t.replace(/^import \{ useCallback/m, 'import { memo, useCallback')
    }
    fs.writeFileSync(f, t, 'utf8')
    console.log('SessionCardNode 已 memo 包装')
  }
}
