import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const late = `  // Re-render the rail/strip when the viewed order changes (viewing another conversation).
  const viewedOrder = useSyncExternalStore(viewOrder.subscribe, viewOrder.get) as string[]
`
if (t.includes(late)) t = t.replace(late, '')
// place the store read before statusEntries
const anchor = `  const statusEntries = useMemo<StatusRailEntry[]>(() => {`
if (!t.includes(anchor)) throw new Error('statusEntries anchor not found')
if (!t.includes('const viewedOrder = useSyncExternalStore(viewOrder.subscribe')) {
  t = t.replace(anchor, `  // Re-render the rail/strip when the viewed order changes (viewing another conversation).
  const viewedOrder = useSyncExternalStore(viewOrder.subscribe, viewOrder.get) as string[]
${anchor}`)
}
fs.writeFileSync(f, t, 'utf8')
console.log('viewedOrder moved before statusEntries')
