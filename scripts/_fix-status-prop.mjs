import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes('function safeProp(')) {
  t = t.replace(
    `function normalizeStore(store: unknown): unknown {`,
    `/** cordis defers the inject check to the property read, so even a successful \`get\` can throw here. */
function safeProp(value: unknown, key: string): unknown {
  try {
    return (value as Record<string, unknown> | undefined)?.[key]
  } catch {
    return undefined
  }
}

function normalizeStore(store: unknown): unknown {`,
  )
}

const before = `  const statusStore = (safeGet(services, 'uiSession') as
    { sessionStatus?: { getSnapshot(): ReadonlyMap<string, SessionStatusFact>; subscribe(l: () => void): () => void } } | undefined)?.sessionStatus`
if (!t.includes(before)) throw new Error('statusStore block not found')
t = t.replace(
  before,
  `  const statusStore = safeProp(safeGet(services, 'uiSession'), 'sessionStatus') as
    | { getSnapshot(): ReadonlyMap<string, SessionStatusFact>; subscribe(l: () => void): () => void }
    | undefined`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('uiSession.sessionStatus 的读取也包进 try/catch')
