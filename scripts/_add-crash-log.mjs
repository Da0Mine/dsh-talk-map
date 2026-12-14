import fs from 'node:fs'

// ── 宿主：把客户端上报写进临时文件，便于我在本机直接读取 ─────────────────────
{
  const f = 'src/host/routes.ts'
  let t = fs.readFileSync(f, 'utf8')
  const before = `            try {
              const body = await readJsonBody(request)
              if (runtime.debugLog !== undefined) runtime.debugLog('client-boot', body)
            } catch { /* an unreadable report is still acknowledged */ }`
    if (!t.includes(before)) throw new Error('client-boot body anchor missing')
  t = t.replace(
    before,
    `            try {
              const body = await readJsonBody(request)
              if (runtime.debugLog !== undefined) runtime.debugLog('client-boot', body)
              // Also land it on disk: the renderer console is unreachable from the agent side, and
              // "the sidebar disappeared" is undebuggable without the client's own stack.
              appendClientReport(body)
            } catch { /* an unreadable report is still acknowledged */ }`,
  )
  if (!t.includes('function appendClientReport(')) {
    const anchor = `/**
 * Title + last-activity per session.`
    if (!t.includes(anchor)) throw new Error('helper anchor missing')
    t = t.replace(
      anchor,
      `/** Append one client report to a bounded temp log (last ~64 KB kept). */
function appendClientReport(body: unknown): void {
  try {
    const file = path.join(os.tmpdir(), 'dsh-talk-map-client.log')
    let text = ''
    try {
      const stat = fs.statSync(file)
      if (stat.size > 65536) {
        text = fs.readFileSync(file, 'utf8').slice(-32768)
      }
    } catch { /* first write */ }
    const line = JSON.stringify({ at: new Date().toISOString(), ...(body as Record<string, unknown>) })
    fs.writeFileSync(file, text + line + '\\n', 'utf8')
  } catch { /* diagnostics must never break the route */ }
}

${anchor}`,
    )
    if (!/^import .*node:fs/m.test(t)) t = `import fs from 'node:fs'\nimport os from 'node:os'\nimport path from 'node:path'\n` + t
    else {
      if (!/from 'node:fs'/.test(t)) t = `import fs from 'node:fs'\n` + t
      if (!/from 'node:os'/.test(t)) t = `import os from 'node:os'\n` + t
      if (!/from 'node:path'/.test(t)) t = `import path from 'node:path'\n` + t
    }
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('宿主：client-boot 现在落盘到 %TEMP%\\dsh-talk-map-client.log')
}

// ── 客户端：模块顶层就装全局错误上报 ─────────────────────────────────────────
{
  const f = 'src/client/index.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('installCrashReporting')) {
    const anchor = `export const name = 'dsh-talk-map'`
    if (!t.includes(anchor)) throw new Error('name anchor missing')
    t = t.replace(
      anchor,
      `/**
 * Report a client failure to the Host (which writes it to %TEMP%\\\\dsh-talk-map-client.log). The
 * renderer console is not reachable from the agent side, so this is the only way to see why the
 * sidebar dies. Installed at module evaluation, before apply().
 */
let crashReports = 0
const reported = new Set<string>()
function installCrashReporting(): void {
  if (typeof window === 'undefined') return
  const send = (kind: string, error: unknown): void => {
    if (crashReports > 20) return
    const value = error as { message?: unknown; stack?: unknown } | undefined
    const message = typeof value?.message === 'string' ? value.message : String(error)
    const stack = typeof value?.stack === 'string' ? value.stack.slice(0, 4000) : undefined
    const key = kind + '|' + message
    if (reported.has(key)) return
    reported.add(key)
    crashReports += 1
    try {
      void fetch('/talk-map/client-boot', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, message, stack, href: location.href }),
      }).catch(() => {})
    } catch { /* nothing else to do */ }
  }
  window.addEventListener('error', (event) => { send('error', event.error ?? event.message) })
  window.addEventListener('unhandledrejection', (event) => { send('rejection', (event as PromiseRejectionEvent).reason) })
  ;(window as unknown as Record<string, unknown>).__talkMapReport = send
}
installCrashReporting()

export const name = 'dsh-talk-map'`,
    )
    // apply 的 catch 也上报
    t = t.replace(
      `  } catch (error) {
    console.error('[dsh-talk-map] client apply failed:', error)`,
      `  } catch (error) {
    console.error('[dsh-talk-map] client apply failed:', error)
    try {
      const report = (window as unknown as Record<string, unknown>).__talkMapReport as ((kind: string, error: unknown) => void) | undefined
      report?.('apply', error)
    } catch { /* ignore */ }`,
    )
  }
  fs.writeFileSync(f, t, 'utf8')
  console.log('客户端：全局错误上报已装')
}
