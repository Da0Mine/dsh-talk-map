/**
 * dsh-talk-map, browser half: one sidebar footer action (toggle) plus one
 * shell.overlay entry (the map itself). Both ride ctx.slots.inject, so the
 * registrations wait for their slots to exist and unwind on plugin unload.
 *
 * Failure policy: apply() must never throw — the web shell fails the whole
 * boot when a plugin apply throws, and an external plugin must not take the
 * GUI down (policy proven by dsh-plugin-market).
 */
import type { AlertSource, LayoutService, TalkMapClientContext, UiWorkspaceService } from './dsh.ts'
import { canvas } from './canvas-store.ts'
import { DEFAULT_HOTKEY, hotkeyMatches } from './hotkey.ts'
import { attachServices, getServices, mapUi, MAP_PANEL_ID } from './map-state.ts'
import { MapOverlay } from './MapOverlay.tsx'
import { RemoteControlPanel, installRemoteEntryHiding } from './RemoteEntry.tsx'
import { MapToggleButton } from './MapToggleButton.tsx'
import { attachAlertSource } from './session-alerts.ts'
import { repairFloodedBoard } from './board-repair.ts'
import { t } from './i18n.ts'

/**
 * ctx.uiWorkspace carries the real session opener. It is not in `inject` so a
 * leaner runtime cannot keep the whole map from mounting; reach it directly when
 * cordis exposes the service, otherwise through ctx.get().
 */
function getServicesForReport(): boolean {
  try {
    return getServices() !== undefined
  } catch {
    return false
  }
}

function resolveUiWorkspace(ctx: TalkMapClientContext): UiWorkspaceService | undefined {
  try {
    const direct = ctx.uiWorkspace
    if (direct !== undefined) return direct
  } catch {
    // Not registered yet: fall through to the optional lookup.
  }
  try {
    const value = typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : undefined
    return value === undefined || value === null ? undefined : value as UiWorkspaceService
  } catch {
    return undefined
  }
}

/** A `ctx.get` wrapper that returns undefined instead of throwing for an undeclared service. */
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

/** Read a service only if present: cordis throws on a member whose service was not injected. */
function optionalService<T>(ctx: unknown, name: string): T | undefined {
  try {
    const value = (ctx as Record<string, unknown>)[name]
    return value === undefined || value === null ? undefined : value as T
  } catch {
    return undefined
  }
}

/** ctx.layout — panel navigation; reached the same way as uiWorkspace. */
function resolveLayout(ctx: TalkMapClientContext): LayoutService | undefined {
  try {
    const direct = ctx.layout
    if (direct !== undefined) return direct
  } catch {
    // Not registered yet: fall through to the optional lookup.
  }
  try {
    const value = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
    return value === undefined || value === null ? undefined : value as LayoutService
  } catch {
    return undefined
  }
}

/** ctx.remote carries the Host event stream; reached the same way as uiWorkspace. */
function resolveRemote(ctx: TalkMapClientContext): AlertSource | undefined {
  try {
    const direct = ctx.remote
    if (direct !== undefined) return direct
  } catch {
    // Not registered yet: fall through to the optional lookup.
  }
  try {
    const value = typeof ctx.get === 'function' ? ctx.get('remote') : undefined
    return value === undefined || value === null ? undefined : value as AlertSource
  } catch {
    return undefined
  }
}

/**
 * Report client failures and boot steps to the Host, which appends them to
 * %TEMP%\\dsh-talk-map-client.log. The renderer console is unreachable from the agent side, and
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

export const name = 'dsh-talk-map'
/**
 * Service injection. 0.3 dropped the client `connection` service (RPC moved into the typed
 * service faces; we already reach the Host over plain `/talk-map/*` HTTP), so waiting for it
 * never resolved and the whole client half stayed inactive.
 */
export const inject = ['slots', 'sessions', 'workspaces', 'layout', 'uiWorkspace', 'remote', 'uiSession']
const exportedInject = inject.join(',')

/**
 * Each page load may import this bundle more than once — the shell serves one
 * aggregate `plugins/??…` script AND a per-plugin one, and a reload can evaluate
 * both in the same document. So `apply` must be **re-entrant**: a second call has
 * to complete its registrations (a silent early return makes the shell judge the
 * entry "not activated", which it treats as fatal and exits — the crash loop
 * observed on 2026-10-26). Registrations are wrapped so a duplicated id can never
 * throw either.
 */
export function apply(ctx: TalkMapClientContext): void {
  try {
    /** Register, but never let a duplicate registration escape. */
    const registerSafely = (slot: string, factory: () => unknown, label: string): void => {
      try {
        ctx.slots.inject(slot, factory as never)
      } catch (error) {
        console.error(`[dsh-talk-map] ${label} registration skipped:`, error)
      }
    }

    // Registrations FIRST: the shell judges activation by what an entry
    // contributed. If the optional wiring below throws (it does on a second load
    // in the same document), the entry must still count as activated — that is
    // exactly the crash loop observed on 2026-10-26.
    reportClient('apply-start', { inject: String(exportedInject) })
    registerSafely('sidebar.footer.action', () => ctx.slots.register({
      name: 'sidebar.footer.action',
      id: 'talk-map',
      order: 10,
      label: () => t('map.toggle'),
    }, MapToggleButton), 'sidebar.footer.action')
    // The remote-control plugin's only entry is a sidebar footer button; the user
    // wants it in the settings page instead. Hide it there, host it here.
    reportClient('registered-footer')
    // 2026-12-14 用户要求：远程控制入口不在侧栏出现（只在设置页）。
    // 用 CSS 隐藏而不是不注册：节点还在，设置页那个「打开远程控制面板」才点得到。
    installRemoteEntryHiding()
    registerSafely('settings.section', () => ctx.slots.register({
      name: 'settings.section',
      id: 'talk-map-remote',
      order: 30,
      label: t('remote.section'),
    }, RemoteControlPanel), 'settings.section')
    registerSafely('main', () => ctx.slots.register({
      name: 'main',
      key: MAP_PANEL_ID,
      label: () => t('map.title'),
    }, MapOverlay), 'main panel')
    reportClient('before-attach', {
      hasSessions: typeof ctx.sessions === 'object',
      hasWorkspaces: typeof ctx.workspaces === 'object',
    })
    attachServices({
      sessions: ctx.sessions,
      workspaces: ctx.workspaces,
      connection: optionalService(ctx, 'connection'),
      uiWorkspace: resolveUiWorkspace(ctx),
      layout: resolveLayout(ctx),
      // Also kept live: a cold boot reaches this plugin before ui-workspace
      // registers, so the click resolves the service through ctx instead.
      // cordis throws when an undeclared service is read ("cannot get property ... without
      // inject"), which used to take the whole sidebar queue down. Never let that escape.
      ctx: safeServiceGetter(ctx),
    })
    reportClient('attached', { hasServices: getServicesForReport() })
    ctx.effect(() => () => { attachServices(undefined) }, 'dsh-talk-map: services')

    // Cold boot: this plugin activates before `connection` has its api and
    // before ui-workspace provides uiWorkspace. cordis re-runs an inject
    // callback once those services exist, so the map can swap in the live
    // handles instead of keeping a pre-connection stub forever.
    if (typeof ctx.inject === 'function') {
      try {
        ctx.inject(['uiWorkspace'], (scoped) => {
          attachServices({
            sessions: ctx.sessions,
            workspaces: ctx.workspaces,
            connection: optionalService(scoped, 'connection') ?? optionalService(ctx, 'connection'),
            uiWorkspace: scoped.uiWorkspace,
            layout: resolveLayout(scoped),
            ctx: safeServiceGetter(scoped),
          })
        })
      } catch (error) {
        console.error('[dsh-talk-map] late service binding failed:', error)
      }
    }

    // Failure lamps: the Host's api-session/error stream, kept until the
    // session runs again or is opened. Wrapped because apply() runs during a
    // hot reload too: any throw here fails this client entry's activation and
    // takes the whole web boot down ("1 entry did not activate"), which is a
    // far worse outcome than losing a lamp.
    ctx.effect(() => {
      try {
        return attachAlertSource(resolveRemote(ctx), ctx.sessions.list)
      } catch (error) {
        console.error('[dsh-talk-map] session alerts unavailable:', error)
        return () => {}
      }
    }, 'dsh-talk-map: session alerts')

    // 2026-12-18: the "ghost prune" (0.8.98) is REMOVED. It deleted every card whose session was
    // missing from one session-list snapshot; on startup that snapshot arrives in pieces, so it
    // wiped the board and the auto-sync re-imported it (twice) at fresh positions.
    // One-time repair of that flood: drop duplicate cards and restore remembered slots.
    ctx.effect(() => repairFloodedBoard(), 'dsh-talk-map: board repair')



    // The map is an ordinary `main` panel (the seat the Plugins page, the map's
    // recycle-bin neighbour and the Plugin Market use), NOT a frame-wide
    // overlay. Two consequences that matter here:
    //   - it reads as a window over the conversation, with the sidebar live;
    //   - with a panel selected and no Session on screen, a session that
    //     finishes is still "unread", so its card can glow (the overlay used to
    //     keep the old conversation mounted, which silently acknowledged it).


    // Toggle hotkey (default ⌥F, user-configurable in the map header).
    // preventDefault stops macOS from typing the dead character (ƒ etc.)
    // into a focused composer. State loads early so the custom binding is
    // live before the map is first opened.
    canvas.ensureLoaded()
    ctx.effect(() => {
      const onKeyDown = (event: KeyboardEvent): void => {
        const hotkey = canvas.get().global?.hotkey ?? DEFAULT_HOTKEY
        if (hotkeyMatches(event, hotkey)) {
          event.preventDefault()
          event.stopPropagation()
          mapUi.toggle()
        }
      }
      window.addEventListener('keydown', onKeyDown, { capture: true })
      return () => { window.removeEventListener('keydown', onKeyDown, { capture: true }) }
    }, 'dsh-talk-map: toggle hotkey')
  } catch (error) {
    console.error('[dsh-talk-map] client apply failed:', error)
    const value = error as { message?: string; stack?: string } | undefined
    reportClient('apply-failed', {
      message: value?.message ?? String(error),
      stack: typeof value?.stack === 'string' ? value.stack.slice(0, 4000) : undefined,
    })
  }
}
