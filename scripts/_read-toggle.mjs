import fs from 'node:fs'

// 1) session-activity：给 UI 一个可订阅的手动标记快照
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('manualSnapshot')) {
    t = t.replace(
      `let snapshot: ReadonlySet<string> = new Set()`,
      `let snapshot: ReadonlySet<string> = new Set()
let manualSnapshot: ReadonlySet<string> = new Set()`,
    )
    t = t.replace(
      `  snapshot = new Set(finished)`,
      `  snapshot = new Set(finished)
  manualSnapshot = new Set(manualUnread)`,
    )
    t = t.replace(
      `  /** True only for marks the user made from the menu (not host-derived lamps). */`,
      `  /** Subscribable view of the hand-made marks (the rails pass it to lampOf). */
  manualSnapshot(): ReadonlySet<string> {
    return manualSnapshot
  },
  /** True only for marks the user made from the menu (not host-derived lamps). */`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('session-activity: manualSnapshot')
  }
}

// 2) SidebarQueue：订阅
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('manualUnread = useSyncExternalStore')) {
    t = t.replace(
      `  const localPinSet = useSyncExternalStore(localPins.subscribe, () => localPins.get())`,
      `  const localPinSet = useSyncExternalStore(localPins.subscribe, () => localPins.get())
  const manualUnread = useSyncExternalStore(sessionActivity.subscribe, () => sessionActivity.manualSnapshot())`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 订阅手动标记')
  }
}

// 3) 菜单：已处于待查看时显示「标为已读」
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('menu.markRead')) {
    t = t.replace(
      `  key: 'unread',
  icon: 'unread',
  label: t('menu.markUnread'),
  onPick: () => {
    const target = props.target.sessionId
    sessionActivity.markFinished(target)
    // Diagnostic wording: tells whether the click reached the store at all.
    flash(\`\${sessionActivity.isFinished(target) ? '已标为未读' : '标记未生效'} · \${target.slice(0, 6)}\`)
    props.onChanged?.()
    props.onClose()
  },`,
      `  key: 'unread',
  icon: 'unread',
  // One item, two directions: a card already waiting to be reviewed offers the opposite action.
  label: unreadNow ? t('menu.markRead') : t('menu.markUnread'),
  onPick: () => {
    const target = props.target.sessionId
    if (unreadNow) {
      sessionActivity.acknowledge(target)
      flash('已标为已读')
    } else {
      sessionActivity.markFinished(target)
      flash(sessionActivity.isFinished(target) ? '已标为待查看' : '标记未生效')
    }
    props.onChanged?.()
    props.onClose()
  },`,
    )
    t = t.replace(
      `  const [busy, setBusy] = useState(false)`,
      `  const [busy, setBusy] = useState(false)
  /** The target is already waiting to be reviewed: the menu offers "mark as read" instead. */
  const unreadNow = sessionActivity.isFinished(props.target.sessionId)`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('菜单: 双向切换')
  }
}

// 4) i18n
{
  const f = 'src/client/i18n.ts'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("'menu.markRead'")) {
    t = t.replace(/(\s*)'menu\.markUnread': '标为待查看',/, `$1'menu.markUnread': '标为待查看',$1'menu.markRead': '标为已读',`)
    t = t.replace(/(\s*)'menu\.markUnread': 'Mark unread',/, `$1'menu.markUnread': 'Mark unread',$1'menu.markRead': 'Mark read',`)
    fs.writeFileSync(f, t, 'utf8')
    console.log('i18n: 标为已读')
  }
}
