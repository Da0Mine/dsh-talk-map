import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8')

// 真正的 rows 循环漏传了手动标记与强制已读 → 这就是"标了不显示/清了还显示"的地方
const old = '      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished)'
const fresh = '      const lamp = lampOf(sessionId, statusById.get(sessionId), summary, alerts, finished, manualUnread, forcedRead)'
if (!t.includes(old)) throw new Error('rows lampOf call missing')
t = t.replace(old, fresh)

// 依赖里补上两个集合，否则 rows 不会因标记变化而重算
const depsOld = '  }, [canvasState.cards, sessions, statusById, alerts, finished, drafts, opened, archivedSessionIds'
const depsNew = '  }, [canvasState.cards, sessions, statusById, alerts, finished, manualUnread, forcedRead, drafts, opened, archivedSessionIds'
if (t.includes(depsOld)) {
  t = t.replace(depsOld, depsNew)
  console.log('rows 依赖已补')
} else {
  console.log('未找到 rows 依赖行，需手动确认')
}
fs.writeFileSync(f, t, 'utf8')
console.log('rows lampOf 已补参数')
