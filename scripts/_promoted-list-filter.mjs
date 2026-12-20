import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `    promotedList: viewedOrder
      .filter(sessionId => sessionId !== activeSession && !rows.some(row => row.sessionId === sessionId))`
if (!t.includes(before)) throw new Error('promotedList filter not found')
t = t.replace(before, `    promotedList: viewedOrder
      .filter(sessionId => {
        if (sessionId === activeSession) return false
        if (rows.some(row => row.sessionId === sessionId)) return false
        const summary = sessions.byId[sessionId]
        if (summary === undefined) return false
        if (summary.origin === 'subagent' || summary.blank === true) return false
        return !archivedSessionIds.has(sessionId)
      })`)
fs.writeFileSync(f, t, 'utf8')
console.log('promotedList filter tightened')
