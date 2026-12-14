import fs from 'node:fs'
const f = 'src/host/routes.ts'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes('async function readTitleInfo(')) {
  const anchor = `/**
 * Register the /talk-map/ routes.`
  if (!t.includes(anchor)) throw new Error('anchor missing')
  t = t.replace(
    anchor,
    `/**
 * Title + last-activity per session. DSH 0.3 keeps the title as a \`title\` projection and no
 * longer on the session header, so a queue built from header fields alone shows raw session ids.
 */
async function readTitleInfo(
  query: unknown,
  sessionIds: readonly string[],
): Promise<Map<string, { title?: string; updatedAt?: number }>> {
  const out = new Map<string, { title?: string; updatedAt?: number }>()
  const read = (query as { readTitleSnapshots?: (ids: readonly string[]) => Promise<readonly unknown[]> }).readTitleSnapshots
  if (typeof read !== 'function' || sessionIds.length === 0) return out
  try {
    const results = await read.call(query, sessionIds)
    for (const raw of results) {
      const result = raw as { status?: string; value?: { session?: { id?: string }; title?: { title?: string; updatedAt?: number } } }
      if (result?.status !== 'fulfilled') continue
      const id = result.value?.session?.id
      if (typeof id !== 'string') continue
      const snapshot = result.value?.title
      const entry: { title?: string; updatedAt?: number } = {}
      if (typeof snapshot?.title === 'string' && snapshot.title !== '') entry.title = snapshot.title
      if (typeof snapshot?.updatedAt === 'number') entry.updatedAt = snapshot.updatedAt
      if (entry.title !== undefined || entry.updatedAt !== undefined) out.set(id, entry)
    }
  } catch {
    // Older builds without the projection: the header fallbacks still apply.
  }
  return out
}

${anchor}`,
  )
}

const before = `          const entries = cards.map((card) => {
            const record = byId.get(card.sessionId)
            const header = (record?.header ?? {}) as Record<string, unknown>
            const title = typeof header.title === 'string' && header.title !== ''
              ? header.title
              : typeof record?.title === 'string' ? record.title : ''
            const updated = [header.updatedAt, record?.updatedAt, header.lastActivityAt]
              .find(value => typeof value === 'number')`
if (!t.includes(before)) throw new Error('entries block missing')
t = t.replace(
  before,
  `          const titleInfo = await readTitleInfo(query, cards.map(card => card.sessionId))
          const entries = cards.map((card) => {
            const record = byId.get(card.sessionId)
            const header = (record?.header ?? {}) as Record<string, unknown>
            const projected = titleInfo.get(card.sessionId)
            const title = projected?.title !== undefined && projected.title !== ''
              ? projected.title
              : typeof header.title === 'string' && header.title !== ''
                ? header.title
                : typeof record?.title === 'string' ? record.title : ''
            const updated = [projected?.updatedAt, header.updatedAt, record?.updatedAt, header.lastActivityAt]
              .find(value => typeof value === 'number')`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('routes.ts 已改：标题走 title 投影')
