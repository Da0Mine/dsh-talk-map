import fs from 'node:fs'
const f = 'src/client/rail-menu.tsx'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `  /** The target is already waiting to be reviewed: the menu offers "mark as read" instead. */
  const unreadNow = sessionActivity.isFinished(props.target.sessionId)`,
  `  /** The target is already waiting to be reviewed: the menu offers "mark as read" instead.
   *  Subscribed, not read once — the menu component is reused between opens, so a plain const froze
   *  the label at whatever the first open saw. */
  const unreadNow = useSyncExternalStore(
    sessionActivity.subscribe,
    () => sessionActivity.isFinished(props.target.sessionId),
  )`,
)
if (!t.includes('useSyncExternalStore')) {
  t = t.replace(/from 'react'/, "from 'react'")
}
fs.writeFileSync(f, t, 'utf8')
console.log('unreadNow 改为订阅')
