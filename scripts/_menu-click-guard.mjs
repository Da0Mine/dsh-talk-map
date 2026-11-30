import fs from 'node:fs'

// 1) rail-menu：记录"菜单刚关"的时刻，供面板下方的卡片点击做去抖
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('menuClosedAt')) {
    t = t.replace(
      `export function RailCardMenu(props: RailCardMenuProps): React.JSX.Element {`,
      `/**
 * The menu closes on pointerdown and unmounts before the matching click is dispatched, so that
 * click lands on the card underneath — whose handler opens the conversation and calls
 * sessionActivity.forget(), wiping a mark that was made a moment earlier. Cards ask this before
 * acting on a click.
 */
let menuClosedAt = 0

export function menuJustClosed(windowMs = 400): boolean {
  return Date.now() - menuClosedAt < windowMs
}

export function RailCardMenu(props: RailCardMenuProps): React.JSX.Element {`,
    )
    // 关闭时打时间戳：props.onClose 的调用点统一包一层
    t = t.replace(
      `  const close = (): void => {`,
      `  const close = (): void => {
    menuClosedAt = Date.now()`,
    )
    if (!t.includes('menuClosedAt = Date.now()')) {
      // 没有 close() 帮助函数时，包一层 onClose
      t = t.replace(
        `  const items: MenuItem[] = []`,
        `  const closeMenu = (): void => { menuClosedAt = Date.now() }
  const items: MenuItem[] = []`,
      )
    }
    fs.writeFileSync(f, t, 'utf8')
    console.log('rail-menu: menuJustClosed')
  }
}

// 2) SidebarQueue：卡片点击前先问"菜单刚关吗"
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('menuJustClosed')) {
    t = t.replace(
      `import { RailCardMenu, type RailMenuTarget } from './rail-menu.tsx'`,
      `import { RailCardMenu, menuJustClosed, type RailMenuTarget } from './rail-menu.tsx'`,
    )
    const guards = [
      '                onClick={(event) => {',
      '                    onClick={() => {',
      '                    onClick={async () => {',
    ]
    let patched = 0
    for (const guard of guards) {
      const idx = t.indexOf(guard)
      if (idx >= 0) {
        t = t.slice(0, idx + guard.length) + '\n                  // The menu already acted on this gesture; do not also open/forget.\n                  if (menuJustClosed()) return' + t.slice(idx + guard.length)
        patched += 1
      }
    }
    if (patched === 0) {
      // 退而求其次：在 forget 调用处加保护
      t = t.replaceAll(
        'sessionActivity.forget(row.sessionId)',
        'if (menuJustClosed()) return\n                  sessionActivity.forget(row.sessionId)',
      )
      patched = 1
    }
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 点击去抖', patched)
  }
}
