import fs from 'node:fs'

// 面板显示 instance
{
  const f = 'src/client/DebugPanel.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('ACTIVITY_INSTANCE')) {
    t = t.replace(
      `import { sessionActivity } from './session-activity.ts'`,
      `import { ACTIVITY_INSTANCE, sessionActivity } from './session-activity.ts'`,
    )
    t = t.replace(
      "    `viewing: ${props.viewing ?? 'none'}`,",
      "    `instance: ${ACTIVITY_INSTANCE}`,\n    `viewing: ${props.viewing ?? 'none'}`,",
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('面板加 instance')
  }
}

// 菜单日志带 instance
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('inst=${ACTIVITY_INSTANCE}')) {
    t = t.replace(
      `import { sessionActivity } from './session-activity.ts'`,
      `import { ACTIVITY_INSTANCE, sessionActivity } from './session-activity.ts'`,
    )
    t = t.replace(
      'debugLog(`menu unread target=${target.slice(0, 10)} unread=${props.target.unread === true} done=${alreadyDone}`)',
      'debugLog(`menu unread target=${target.slice(0, 10)} unread=${props.target.unread === true} done=${alreadyDone} inst=${ACTIVITY_INSTANCE}`)',
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('菜单日志带 instance')
  }
}
