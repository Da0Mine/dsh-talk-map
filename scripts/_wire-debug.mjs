import fs from 'node:fs'

// rail-menu 里点这个菜单项时打一行日志，方便在面板里看
{
  const f = 'src/client/rail-menu.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('debugLog')) {
    t = t.replace(
      `import { sessionActivity } from './session-activity.ts'`,
      `import { debugLog } from './DebugPanel.tsx'\nimport { sessionActivity } from './session-activity.ts'`,
    )
    t = t.replace(
      `        const alreadyDone = props.target.unread === true || sessionActivity.isFinished(target)`,
      `        const alreadyDone = props.target.unread === true || sessionActivity.isFinished(target)
        debugLog(\`menu unread target=\${target.slice(0, 10)} unread=\${props.target.unread === true} done=\${alreadyDone}\`)`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('rail-menu: 打点')
  }
}

// SidebarQueue：挂面板 + 头部按钮
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')

  if (!t.includes('DebugPanel')) {
    t = t.replace(
      `import { sessionActivity } from './session-activity.ts'`,
      `import { DebugPanel, debugLog } from './DebugPanel.tsx'\nimport { sessionActivity } from './session-activity.ts'`,
    )
    t = t.replace(
      `  const [atRecent, setAtRecent] = useState(false)`,
      `  const [debugOpen, setDebugOpen] = useState(false)
  const [atRecent, setAtRecent] = useState(false)`,
    )
    // 头部加一个「调试」按钮
    t = t.replace(
      `        <span className={styles['sidebarQueueCount']}>{atRecent ? unpinnedRecentRows.length : rows.length}</span>`,
      `        <span className={styles['sidebarQueueCount']}>{atRecent ? unpinnedRecentRows.length : rows.length}</span>
        <button
          type="button"
          onClick={() => { setDebugOpen(open => !open) }}
          style={{ marginLeft: 6, font: '9px/1 ui-monospace, monospace', padding: '1px 5px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.18)', background: 'transparent', color: 'inherit', opacity: 0.6, cursor: 'pointer' }}
        >
          调试
        </button>`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('SidebarQueue: 头部按钮')
  }
}
