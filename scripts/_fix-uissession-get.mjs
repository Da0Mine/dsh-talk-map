import fs from 'node:fs'

// 1) 服务读取一律吞掉 cordis 的 "without inject" 抛错
{
  const f = 'src/client/index.ts'
  let t = fs.readFileSync(f, 'utf8')
  const before = `      ctx: { get: typeof ctx.get === 'function' ? (name: string) => ctx.get?.(name) : undefined },`
  if (!t.includes(before)) throw new Error('ctx.get wiring (attach) not found')
  t = t.replace(
    before,
    `      // cordis throws when an undeclared service is read ("cannot get property ... without
      // inject"), which used to take the whole sidebar queue down. Never let that escape.
      ctx: safeServiceGetter(ctx),`,
  )

  const scopedBefore = `            ctx: { get: typeof scoped.get === 'function' ? (name: string) => scoped.get?.(name) : undefined },`
  if (t.includes(scopedBefore)) {
    t = t.replace(scopedBefore, `            ctx: safeServiceGetter(scoped),`)
  }

  if (!t.includes('function safeServiceGetter(')) {
    const anchor = `/** Read a service only if present: cordis throws on a member whose service was not injected. */`
    if (!t.includes(anchor)) throw new Error('optionalService anchor missing')
    t = t.replace(
      anchor,
      `/** A \`ctx.get\` wrapper that returns undefined instead of throwing for an undeclared service. */
function safeServiceGetter(ctx: unknown): { get: (name: string) => unknown } {
  return {
    get: (name: string): unknown => {
      try {
        const getter = (ctx as { get?: (key: string) => unknown }).get
        return typeof getter === 'function' ? getter.call(ctx, name) : undefined
      } catch {
        return undefined
      }
    },
  }
}

${anchor}`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('safeServiceGetter 已接上')
}

// 2) 队列的 status 读取再套一层 try/catch（双保险）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  const before = `  const statusStore = (services?.ctx?.get?.('uiSession') as`
  if (!t.includes(before)) throw new Error('statusStore read not found')
  t = t.replace(
    before,
    `  const statusStore = (safeGet(services, 'uiSession') as`,
  )
  if (!t.includes('function safeGet(')) {
    t = t.replace(
      `function normalizeStore(store: unknown): unknown {`,
      `/** services.ctx.get can throw in this DSH version; read it defensively. */
function safeGet(services: unknown, name: string): unknown {
  try {
    const getter = (services as { ctx?: { get?: (key: string) => unknown } } | undefined)?.ctx?.get
    return typeof getter === 'function' ? getter(name) : undefined
  } catch {
    return undefined
  }
}

function normalizeStore(store: unknown): unknown {`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue 的 uiSession 读取已加保险')
}
