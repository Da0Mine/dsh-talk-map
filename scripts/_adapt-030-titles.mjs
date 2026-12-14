import fs from 'node:fs'

// ── 1) 类型：0.3 的标题来自 title 投影，不在 header 上 ────────────────────────
{
  const f = 'src/host/dsh-host.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('readTitleSnapshots?')) {
    t = t.replace(
      `export interface SessionQueryService {
  listSessions(signal?: AbortSignal): Promise<SessionRecordLite[]>`,
      `export interface SessionQueryService {
  listSessions(signal?: AbortSignal): Promise<SessionRecordLite[]>
  /**
   * 0.3 moved the title out of the session header into the \`title\` projection: fold it per
   * session in one corpus observation. Absent on older builds, where header.title still exists.
   */
  readTitleSnapshots?(sessionIds: readonly string[], signal?: AbortSignal): Promise<readonly {
    status: 'fulfilled' | 'rejected'
    value?: { session?: { id?: string }; title?: { title?: string; updatedAt?: number } }
    reason?: unknown
  }[]>`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('SessionQueryService 加了 readTitleSnapshots')
}

// ── 2) 队列路由：标题与时间改从 title 投影读 ──────────────────────────────────
{
  const f = 'src/host/routes.ts'
  let t = fs.readFileSync(f, 'utf8')

  if (!t.includes('async function readTitleInfo(')) {
    const anchor = '/** Register the /talk-map/ routes.'
    if (!t.includes(anchor)) throw new Error('routes anchor not found')
    t = t.replace(
      anchor,
      `/**
 * Title + last-activity per session. DSH 0.3 stores the title as a \`title\` projection and no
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
    // Older builds without the projection: the header fallbacks below still apply.
  }
  return out
}

/** Register the /talk-map/ routes.`,
    )
  }

  // 使用：在 byId 建好之后批量读标题
  t = t.replace(
    `          const entries = cards.map((card) => {
            const record = byId.get(card.sessionId)
            const header = (record?.header ?? {}) as Record<string, unknown>
            const title = typeof header.title === 'string' && header.title !== ''
              ? header.title
              : typeof record?.title === 'string' ? record.title : ''
            const updated = [header.updatedAt, record?.updatedAt, header.lastActivityAt]
              .find(value => typeof value === 'number')`,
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
  console.log('队列路由改用 title 投影')
}
