import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes('function toStatusMap(')) {
  const anchor = `  observe(`
  if (!t.includes(anchor)) throw new Error('observe anchor missing')
  t = t.replace(
    anchor,
    `  observe(`,
  )
  // 在对象字面量之前插入工具函数
  const head = t.indexOf('export const sessionActivity')
  if (head < 0) throw new Error('sessionActivity declaration missing')
  t = t.slice(0, head) + `/**
 * The status snapshot is a Map in older builds and a plain record in DSH 0.3; both must work,
 * because \`status.keys()\` on a record throws "keys is not a function".
 */
function toStatusMap(input: unknown): ReadonlyMap<string, SessionStatusFact> {
  if (input instanceof Map) return input as ReadonlyMap<string, SessionStatusFact>
  if (input !== null && typeof input === 'object') {
    const candidate = input as { keys?: unknown; get?: unknown }
    if (typeof candidate.keys === 'function' && typeof candidate.get === 'function') {
      return input as ReadonlyMap<string, SessionStatusFact>
    }
    const out = new Map<string, SessionStatusFact>()
    for (const key of Object.keys(input as Record<string, unknown>)) {
      const value = (input as Record<string, unknown>)[key]
      if (value !== undefined && value !== null) out.set(key, value as SessionStatusFact)
    }
    return out
  }
  return new Map()
}

` + t.slice(head)
}

t = t.replace(
  `  observe(
    status: ReadonlyMap<string, SessionStatusFact>,
    summaries: Readonly<Record<string, SummaryLike>>,
    options?: { onlyBackground?: boolean },
  ): void {
    let changed = false
    const ids = new Set<string>([...status.keys(), ...Object.keys(summaries)])`,
  `  observe(
    statusInput: ReadonlyMap<string, SessionStatusFact> | Readonly<Record<string, SessionStatusFact>> | undefined,
    summaries: Readonly<Record<string, SummaryLike>>,
    options?: { onlyBackground?: boolean },
  ): void {
    let changed = false
    const status = toStatusMap(statusInput)
    const ids = new Set<string>([...status.keys(), ...Object.keys(summaries)])`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('observe 现在同时接受 Map 与普通对象')
