import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `  }, [canvasState.cards, rows, sessions, finishHistory, readMarks, previews, archivedSessionIds, activeSession])`
if (!t.includes(before)) throw new Error('recentRows deps line not found')
t = t.replace(before, `  }, [canvasState.cards, rows, sessions, finishHistory, readMarks, previews, archivedSessionIds, activeSession, viewedOrder, queueOrder])`)
fs.writeFileSync(f, t, 'utf8')
console.log('recentRows deps updated')
