import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`    manualOrder: [...order],`, `    manualOrder: [...sharedOrderIds],`)
fs.writeFileSync(f, t, 'utf8')
console.log('MapCanvas: manualOrder 用 sessionId 语汇')
