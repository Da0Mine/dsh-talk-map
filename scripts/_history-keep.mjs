import fs from 'node:fs'

// 1) 子代理会话不写完成历史（从源头排除，避免重启后被当成"真实会话"）
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `      if (wasRunning === true && !history.has(sessionId)) {`,
    `      // Subagent runs (dsh-mnemon delegates a lot of them) are not user tasks: keeping them in
      // the history is what made them show up in「最近的任务」after a restart.
      const subagent = row?.origin === 'subagent'
      if (!subagent && wasRunning === true && !history.has(sessionId)) {`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('session-activity: 子代理不写历史')
}

// 2) 外侧栏合成条目：允许"会话列表里暂时没有"的历史会话（重启后列表只含当前工作区）
{
  const f = 'src/client/SidebarQueue.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `      .filter(sessionId => {
        const summary = sessions.byId[sessionId]
        if (summary === undefined) return false
        if (summary.origin === 'subagent') return false
        if (summary.blank === true) return false
        if (archivedSessionIds.has(sessionId)) return false
        return true
      })`,
    `      .filter(sessionId => {
        const summary = sessions.byId[sessionId]
        // A missing summary is normal right after a restart (the list only holds the current
        // workspace): requiring it dropped most of the history and the list looked truncated.
        if (summary !== undefined) {
          if (summary.origin === 'subagent') return false
          if (summary.blank === true) return false
        }
        if (archivedSessionIds.has(sessionId)) return false
        return true
      })`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('SidebarQueue: 允许未知会话')
}
