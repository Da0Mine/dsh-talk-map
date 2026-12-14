import fs from 'node:fs'
const f = 'src/client/index.ts'
let t = fs.readFileSync(f, 'utf8')

if (!t.includes('installCrashReporting')) {
  const anchor = `export const name = 'dsh-talk-map'`
  if (!t.includes(anchor)) throw new Error('name anchor missing')
  t = t.replace(
    anchor,
    `/**
 * Report client failures and boot steps to the Host, which appends them to
 * %TEMP%\\\\dsh-talk-map-client.log. The renderer console is unreachable from the agent side, and
 * "the sidebar disappeared" cannot be diagnosed without the client's own stack.
 */
const reported = new Set<string>()
let reports = 0
function reportClient(kind: string, payload: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined' || reports > 40) return
  const message = typeof payload.message === 'string' ? payload.message : ''
  const key = kind + '|' + message
  if (reported.has(key)) return
  reported.add(key)
  reports += 1
  try {
    void fetch('/talk-map/client-boot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind, ...payload, href: location.href }),
    }).catch(() => {})
  } catch { /* nothing else to do */ }
}

function installCrashReporting(): void {
  if (typeof window === 'undefined') return
  reportClient('module-eval', { version: 'boot' })
  window.addEventListener('error', (event) => {
    const error = event.error as { message?: string; stack?: string } | undefined
    reportClient('error', {
      message: error?.message ?? String(event.message ?? ''),
      stack: typeof error?.stack === 'string' ? error.stack.slice(0, 4000) : undefined,
    })
  })
  window.addEventListener('unhandledrejection', (event) => {
    const reason = (event as PromiseRejectionEvent).reason as { message?: string; stack?: string } | undefined
    reportClient('rejection', {
      message: reason?.message ?? String(reason ?? ''),
      stack: typeof reason?.stack === 'string' ? reason.stack.slice(0, 4000) : undefined,
    })
  })
}
installCrashReporting()

export const name = 'dsh-talk-map'`,
  )

  // apply 内分步打点
  t = t.replace(
    `    registerSafely('sidebar.footer.action', () => ctx.slots.register({`,
    `    reportClient('apply-start', { inject: String(exportedInject) })
    registerSafely('sidebar.footer.action', () => ctx.slots.register({`,
  )
  t = t.replace(
    `    installRemoteEntryHiding()`,
    `    reportClient('registered-footer')
    installRemoteEntryHiding()`,
  )
  t = t.replace(
    `    attachServices({
      sessions: ctx.sessions,`,
    `    reportClient('before-attach', {
      hasSessions: typeof ctx.sessions === 'object',
      hasWorkspaces: typeof ctx.workspaces === 'object',
    })
    attachServices({
      sessions: ctx.sessions,`,
  )
  t = t.replace(
    `    ctx.effect(() => () => { attachServices(undefined) }, 'dsh-talk-map: services')`,
    `    reportClient('attached', { hasServices: getServicesForReport() })
    ctx.effect(() => () => { attachServices(undefined) }, 'dsh-talk-map: services')`,
  )
  t = t.replace(
    `  } catch (error) {
    console.error('[dsh-talk-map] client apply failed:', error)`,
    `  } catch (error) {
    console.error('[dsh-talk-map] client apply failed:', error)
    const value = error as { message?: string; stack?: string } | undefined
    reportClient('apply-failed', {
      message: value?.message ?? String(error),
      stack: typeof value?.stack === 'string' ? value.stack.slice(0, 4000) : undefined,
    })`,
  )

  // 需要两个小工具：注入列表快照 + 服务是否就绪
  t = t.replace(
    `export const inject = ['slots', 'sessions', 'workspaces', 'layout', 'uiWorkspace']`,
    `export const inject = ['slots', 'sessions', 'workspaces', 'layout', 'uiWorkspace']
const exportedInject = inject.join(',')`,
  )
  t = t.replace(
    `function resolveUiWorkspace(ctx: TalkMapClientContext): UiWorkspaceService | undefined {`,
    `function getServicesForReport(): boolean {
  try {
    return getServices() !== undefined
  } catch {
    return false
  }
}

function resolveUiWorkspace(ctx: TalkMapClientContext): UiWorkspaceService | undefined {`,
  )
  t = t.replace(
    `import { attachServices, mapUi, MAP_PANEL_ID } from './map-state.ts'`,
    `import { attachServices, getServices, mapUi, MAP_PANEL_ID } from './map-state.ts'`,
  )
}
fs.writeFileSync(f, t, 'utf8')
console.log('客户端：崩溃上报 + 分步打点已加')
