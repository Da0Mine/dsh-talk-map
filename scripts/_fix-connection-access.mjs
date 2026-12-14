import fs from 'node:fs'
const f = 'src/client/index.ts'
let t = fs.readFileSync(f, 'utf8')

// 0.3 没有 connection 服务：直接读 ctx.connection 在 cordis 里会抛（未声明注入），
// 这个 throw 发生在 attachServices({...}) 的参数求值里 → 被外层 catch 吞掉 →
// attachServices 从未执行 → getServices() 永远 undefined（标题空 + 地图打不开）。
if (!t.includes('function optionalService(')) {
  t = t.replace(
    `/** ctx.layout — panel navigation; reached the same way as uiWorkspace. */`,
    `/** Read a service only if present: cordis throws on a member whose service was not injected. */
function optionalService<T>(ctx: unknown, name: string): T | undefined {
  try {
    const value = (ctx as Record<string, unknown>)[name]
    return value === undefined || value === null ? undefined : value as T
  } catch {
    return undefined
  }
}

/** ctx.layout — panel navigation; reached the same way as uiWorkspace. */`,
  )
}

t = t.replace(`      connection: ctx.connection,`, `      connection: optionalService(ctx, 'connection'),`)

t = t.replace(
  `        ctx.inject(['connection', 'uiWorkspace'], (scoped) => {`,
  `        ctx.inject(['uiWorkspace'], (scoped) => {`,
)
t = t.replace(
  `            connection: scoped.connection ?? ctx.connection,`,
  `            connection: optionalService(scoped, 'connection') ?? optionalService(ctx, 'connection'),`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('connection 访问改为安全读取，晚绑定注入去掉 connection')
