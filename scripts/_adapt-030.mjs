import fs from 'node:fs'

// ── 1) 客户端模块依赖：@deepseek-ai/dsh-client-runtime 在 0.3.0 已被移除 ─────────
{
  const f = 'package.json'
  const pkg = JSON.parse(fs.readFileSync(f, 'utf8'))
  pkg.dsh.client.inject = ['@deepseek-ai/dsh-client-ui-slots']
  fs.writeFileSync(f, JSON.stringify(pkg, null, 2) + '\n')
  console.log('dsh.client.inject →', pkg.dsh.client.inject.join(', '))
}

// ── 2) 服务注入：0.3 不再有客户端 connection 服务 ─────────────────────────────
{
  const f = 'src/client/index.ts'
  let t = fs.readFileSync(f, 'utf8')
  const before = `export const inject = ['slots', 'sessions', 'workspaces', 'connection']`
  if (!t.includes(before)) throw new Error('inject line not found')
  t = t.replace(
    before,
    `/**
 * Service injection. 0.3 dropped the client \`connection\` service (RPC moved into the typed
 * service faces; we already reach the Host over plain \`/talk-map/*\` HTTP), so waiting for it
 * never resolved and the whole client half stayed inactive.
 */
export const inject = ['slots', 'sessions', 'workspaces']`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('inject → slots, sessions, workspaces')
}

// ── 3) callRpc：没有连接句柄时退回同源 HTTP ───────────────────────────────────
{
  const f = 'src/client/rpc.ts'
  let t = fs.readFileSync(f, 'utf8')
  const anchor = `  const rpc = connectionService()?.rpc
  if (rpc === undefined) throw new Error(t('spawn.apiUnavailable'))`
  if (!t.includes(anchor)) throw new Error('rpc anchor not found')
  t = t.replace(
    anchor,
    `  const rpc = connectionService()?.rpc
  if (rpc === undefined) return callRpcOverHttp<T>(endpoint, request)`,
  )
  const insertAt = t.indexOf('/** Report a client-side failure to the Host log, so it is diagnosable later. */')
  if (insertAt < 0) throw new Error('reportToHost anchor not found')
  t = t.slice(0, insertAt) + `/**
 * Fallback for builds without the shared connection handle: the same endpoint over same-origin
 * HTTP, with the wire shape the RPC face uses ({ args: { request } }, { ok, value | error }).
 */
async function callRpcOverHttp<T>(endpoint: string, request: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/' + endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ args: { request } }),
  })
  const text = await response.text()
  let payload: { ok?: boolean; value?: T; error?: RpcFailure } | undefined
  try {
    payload = JSON.parse(text) as { ok?: boolean; value?: T; error?: RpcFailure }
  } catch {
    throw new Error(\`\${endpoint}: unexpected response (\${response.status})\`)
  }
  if (payload?.ok !== true) {
    const failure = payload?.error
    throw new Error(\`\${endpoint}: \${failure?.message ?? failure?.code ?? \`failed (\${response.status})\`}\`)
  }
  return payload.value as T
}

` + t.slice(insertAt)
  fs.writeFileSync(f, t, 'utf8')
  console.log('callRpc 加了 HTTP 兜底')
}
