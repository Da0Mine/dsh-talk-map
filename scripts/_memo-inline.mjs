import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')
// nodeTypes 在文件前部，memo 常量在其后 → 直接在对象里调用，避免 TDZ
t = t.replace(
  `  // Memoised per node: with a 100-card board every preview/lamp update re-rendered all of them.
  sessionCard: MemoSessionCard,`,
  `  // Memoised per node: with a 100-card board every preview/lamp update re-rendered all of them.
  sessionCard: memo(SessionCardNode),`,
)
t = t.replace(`const MemoSessionCard = memo(SessionCardNode)\n\n`, '')
fs.writeFileSync(f, t, 'utf8')
console.log('改为内联 memo，避免 TDZ')
